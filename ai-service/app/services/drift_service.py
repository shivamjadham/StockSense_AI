from datetime import datetime
from typing import Dict, Any, List, Optional
import numpy as np
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from scipy.stats import ks_2samp

from app.config import settings
from app.core.logging import logger
from app.services.data_preprocessor import DataPreprocessor
from app.services.feature_engineering import FeatureEngineeringService

MONITORED_FEATURES = [
    "returns_1d",
    "returns_5d",
    "rsi_14",
    "macd",
    "volatility_10d",
    "volume_ratio",
    "bb_width",
]


class DriftMonitoringService:
    """
    Monitors input feature data drift (PSI & Kolmogorov-Smirnov test) separately
    from model predictive degradation (recent vs baseline RMSE when actuals exist).
    """

    def __init__(self):
        self.preprocessor = DataPreprocessor()
        self.feature_service = FeatureEngineeringService()

    @staticmethod
    def _compute_psi(expected: np.ndarray, actual: np.ndarray, bins: int = 8) -> float:
        if len(expected) < 5 or len(actual) < 5:
            return 0.0
        quantiles = np.linspace(0, 100, bins + 1)
        breakpoints = np.unique(np.percentile(expected, quantiles))
        if len(breakpoints) < 2:
            return 0.0
        exp_counts, _ = np.histogram(expected, bins=breakpoints)
        act_counts, _ = np.histogram(actual, bins=breakpoints)

        exp_pct = np.clip(exp_counts / max(len(expected), 1), 1e-4, None)
        act_pct = np.clip(act_counts / max(len(actual), 1), 1e-4, None)
        psi = float(np.sum((act_pct - exp_pct) * np.log(act_pct / exp_pct)))
        return round(max(0.0, psi), 4)

    def check_model_drift(self, model_name: str = "XGBoost Regressor", stock_id: Optional[str] = None) -> Dict[str, Any]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("SELECT id, name, algorithm, version FROM ml_models WHERE name = %s;", (model_name,))
                model = cur.fetchone()
                if not model:
                    raise ValueError(f"Model {model_name} not found")

                cur.execute(
                    'SELECT rmse FROM model_evaluations WHERE "modelId" = %s ORDER BY "evaluatedAt" DESC LIMIT 1;',
                    (model["id"],),
                )
                ev = cur.fetchone()
                baseline_rmse = float(ev["rmse"]) if ev else None
        finally:
            conn.close()

        # Gather feature distributions chronologically
        stocks = [{"id": stock_id}] if stock_id else self.preprocessor.fetch_all_stocks()
        baseline_frames = []
        recent_frames = []

        for st in stocks:
            df = self.preprocessor.fetch_stock_history_from_db(stock_id=st["id"])
            if len(df) < 35:
                continue
            X, _ = self.feature_service.extract_features_and_target(df)
            if len(X) < 25:
                continue
            split = int(len(X) * 0.75)
            baseline_frames.append(X.iloc[:split])
            recent_frames.append(X.iloc[split:])

        if not baseline_frames or not recent_frames:
            report = {
                "model_id": model["id"],
                "model_name": model["name"],
                "stock_id": stock_id,
                "data_drift_score": None,
                "data_drift_status": "INSUFFICIENT_DATA",
                "performance_status": "INSUFFICIENT_DATA",
                "baseline_rmse": baseline_rmse,
                "recent_rmse": None,
                "prediction_mean_shift": None,
                "matched_actuals_count": 0,
                "evaluated_samples": 0,
                "feature_drift_details": {},
                "summary": "Insufficient baseline/recent feature windows (<25 rows) to compute reliable statistical drift.",
                "checked_at": datetime.now().isoformat(),
            }
            self._persist_report(report)
            return report

        base_df = pd.concat(baseline_frames, ignore_index=True)
        rec_df = pd.concat(recent_frames, ignore_index=True)

        feature_details: Dict[str, Any] = {}
        psi_scores = []
        significant_ks_count = 0

        for col in MONITORED_FEATURES:
            b_vals = base_df[col].dropna().values
            r_vals = rec_df[col].dropna().values
            if len(b_vals) < 10 or len(r_vals) < 5:
                continue
            psi = self._compute_psi(b_vals, r_vals)
            ks_stat, ks_p = ks_2samp(b_vals, r_vals)
            psi_scores.append(psi)
            if ks_p < 0.01 and psi >= 0.2:
                significant_ks_count += 1
            feature_details[col] = {
                "psi": psi,
                "ks_statistic": round(float(ks_stat), 4),
                "ks_p_value": round(float(ks_p), 4),
                "baseline_mean": round(float(np.mean(b_vals)), 4),
                "recent_mean": round(float(np.mean(r_vals)), 4),
                "status": "DRIFT" if psi >= 0.25 else "SHIFT" if psi >= 0.1 else "STABLE",
            }

        avg_psi = round(float(np.mean(psi_scores)), 4) if psi_scores else 0.0

        # Distinguish normal market fluctuations vs statistical regime shift
        if len(rec_df) < 10:
            data_drift_status = "INSUFFICIENT_DATA"
        elif avg_psi >= 0.25 or significant_ks_count >= 3:
            data_drift_status = "DRIFT_DETECTED"
        elif avg_psi >= 0.10 or significant_ks_count >= 1:
            data_drift_status = "WARNING"
        else:
            data_drift_status = "NORMAL"

        # Prediction distribution & Actual vs Predicted RMSE check
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                pred_query = """
                    SELECT sp."predictedPrice", sp."currentPrice", sp."targetDate", sp."stockId",
                           (
                               SELECT hp.close
                               FROM historical_prices hp
                               WHERE hp."stockId" = sp."stockId"
                                 AND hp.date::date = sp."targetDate"::date
                               LIMIT 1
                           ) as actual_close
                    FROM stock_predictions sp
                    WHERE sp."modelId" = %s
                """
                params: List[Any] = [model["id"]]
                if stock_id:
                    pred_query += ' AND sp."stockId" = %s'
                    params.append(stock_id)
                pred_query += ' ORDER BY sp."createdAt" DESC LIMIT 100;'
                cur.execute(pred_query, tuple(params))
                preds = cur.fetchall()
        finally:
            conn.close()

        pred_shift_pct: Optional[float] = None
        if preds:
            returns_pred = [
                ((float(p["predictedPrice"]) - float(p["currentPrice"])) / max(float(p["currentPrice"]), 1e-6)) * 100.0
                for p in preds
            ]
            pred_shift_pct = round(float(np.mean(returns_pred)), 3)

        matched = [p for p in preds if p["actual_close"] is not None]
        matched_count = len(matched)
        recent_rmse: Optional[float] = None

        if matched_count < 3 or baseline_rmse is None:
            perf_status = "INSUFFICIENT_DATA"
        else:
            sq_errs = [(float(p["actual_close"]) - float(p["predictedPrice"])) ** 2 for p in matched]
            recent_rmse = round(float(np.sqrt(np.mean(sq_errs))), 2)
            ratio = recent_rmse / max(baseline_rmse, 1e-4)
            if ratio > 1.60 and matched_count >= 5:
                perf_status = "DEGRADED"
            elif ratio > 1.25:
                perf_status = "WARNING"
            else:
                perf_status = "NORMAL"

        summary = (
            f"Data Drift: {data_drift_status} (Avg PSI={avg_psi} across {len(rec_df)} recent samples). "
            f"Model Performance: {perf_status} "
            + (
                f"(Recent RMSE=₹{recent_rmse} vs Baseline RMSE=₹{baseline_rmse} over {matched_count} realized targets)."
                if recent_rmse is not None
                else f"({matched_count} realized actual targets matched so far; waiting for upcoming session closes)."
            )
        )

        report = {
            "model_id": model["id"],
            "model_name": model["name"],
            "stock_id": stock_id,
            "data_drift_score": avg_psi,
            "data_drift_status": data_drift_status,
            "performance_status": perf_status,
            "baseline_rmse": baseline_rmse,
            "recent_rmse": recent_rmse,
            "prediction_mean_shift": pred_shift_pct,
            "matched_actuals_count": matched_count,
            "evaluated_samples": len(rec_df),
            "feature_drift_details": feature_details,
            "summary": summary,
            "checked_at": datetime.now().isoformat(),
        }

        self._persist_report(report)
        return report

    def get_drift_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT r.id, r."modelId", m.name as model_name, r."stockId",
                           r."dataDriftScore", r."dataDriftStatus", r."performanceStatus",
                           r."baselineRmse", r."recentRmse", r."predictionMeanShift",
                           r."matchedActualsCount", r."evaluatedSamples",
                           r."featureDriftDetails", r.summary, r."checkedAt"
                    FROM model_drift_reports r
                    JOIN ml_models m ON r."modelId" = m.id
                    ORDER BY r."checkedAt" DESC
                    LIMIT %s;
                    """,
                    (limit,),
                )
                return cur.fetchall()
        finally:
            conn.close()

    def _persist_report(self, r: Dict[str, Any]):
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO model_drift_reports (
                        id, "modelId", "stockId", "dataDriftScore", "dataDriftStatus",
                        "performanceStatus", "baselineRmse", "recentRmse", "predictionMeanShift",
                        "matchedActualsCount", "evaluatedSamples", "featureDriftDetails", summary, "checkedAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW()
                    );
                    """,
                    (
                        r["model_id"],
                        r["stock_id"],
                        r["data_drift_score"],
                        r["data_drift_status"],
                        r["performance_status"],
                        r["baseline_rmse"],
                        r["recent_rmse"],
                        r["prediction_mean_shift"],
                        r["matched_actuals_count"],
                        r["evaluated_samples"],
                        Json(r["feature_drift_details"]),
                        r["summary"],
                    ),
                )
                conn.commit()
        except Exception as e:
            logger.warning(f"Failed to persist drift report: {e}")
        finally:
            conn.close()
