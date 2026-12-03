import math
from datetime import datetime
from typing import Dict, Any, List, Optional
import numpy as np
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor, Json

from app.config import settings
from app.core.logging import logger
from app.services.data_preprocessor import DataPreprocessor

RISK_FREE_RATE_ANNUAL = 0.065  # 6.5% RBI Repo / 91-Day T-Bill annual proxy
TRADING_DAYS_PER_YEAR = 252
MIN_REQUIRED_CANDLES = 20


class RiskService:
    """Computes quantitative stock & portfolio risk metrics strictly from stored historical prices."""

    def __init__(self):
        self.preprocessor = DataPreprocessor()

    def _compute_benchmark_returns(self, lookback_days: int) -> pd.Series:
        """Builds an equal-weighted market proxy return series from all stocks in historical_prices."""
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT hp.date::date AS dt, s.symbol, hp.close
                    FROM historical_prices hp
                    JOIN stocks s ON hp."stockId" = s.id
                    ORDER BY hp.date ASC;
                    """
                )
                rows = cur.fetchall()
        finally:
            conn.close()

        if not rows:
            return pd.Series(dtype=float)

        df = pd.DataFrame(rows)
        pivot = df.pivot_table(index="dt", columns="symbol", values="close", aggfunc="last").sort_index()
        if lookback_days > 0 and len(pivot) > lookback_days:
            pivot = pivot.iloc[-lookback_days:]
        returns_df = pivot.pct_change().dropna(how="all")
        return returns_df.mean(axis=1).dropna()

    def analyze_stock_risk(self, stock_id: str, lookback_days: int = 90) -> Dict[str, Any]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    'SELECT id, symbol, "companyName" as company_name, "isSampleData" as is_sample_data FROM stocks WHERE id = %s;',
                    (stock_id,),
                )
                stock = cur.fetchone()
                if not stock:
                    raise ValueError(f"Stock {stock_id} not found")
        finally:
            conn.close()

        df = self.preprocessor.fetch_stock_history_from_db(stock_id=stock_id)
        if not df.empty and lookback_days > 0 and len(df) > lookback_days:
            df = df.iloc[-lookback_days:].copy()

        data_points = len(df)
        now_iso = datetime.now().isoformat()
        disclaimer = "Educational research metrics based on historical sample prices. Not financial advice or a guarantee of future risk."

        if data_points < MIN_REQUIRED_CANDLES:
            return {
                "stock_id": stock["id"],
                "symbol": stock["symbol"],
                "company_name": stock["company_name"],
                "calculation_period_days": lookback_days,
                "data_points_used": data_points,
                "historical_volatility_daily_pct": None,
                "annualized_volatility_pct": None,
                "max_drawdown_pct": None,
                "sharpe_ratio": None,
                "beta": None,
                "var_95_daily_pct": None,
                "var_99_daily_pct": None,
                "risk_level": "INSUFFICIENT_DATA",
                "benchmark_used": "Equal-Weighted Sample Market Proxy",
                "assumptions": {
                    "message": f"At least {MIN_REQUIRED_CANDLES} historical closing candles are required; found {data_points}.",
                    "risk_free_rate_annual_pct": RISK_FREE_RATE_ANNUAL * 100,
                    "trading_days_per_year": TRADING_DAYS_PER_YEAR,
                },
                "calculated_at": now_iso,
                "is_sample_data": bool(stock["is_sample_data"]),
                "disclaimer": disclaimer,
            }

        df["dt"] = pd.to_datetime(df["date"]).dt.date
        df = df.sort_values("dt").drop_duplicates(subset=["dt"])
        df["ret"] = df["close"].pct_change()
        returns = df["ret"].dropna()

        daily_vol = float(returns.std(ddof=1))
        ann_vol = float(daily_vol * math.sqrt(TRADING_DAYS_PER_YEAR))
        mean_daily_ret = float(returns.mean())
        ann_ret = mean_daily_ret * TRADING_DAYS_PER_YEAR
        sharpe = float((ann_ret - RISK_FREE_RATE_ANNUAL) / ann_vol) if ann_vol > 1e-8 else 0.0

        # Maximum drawdown
        closes = df["close"].astype(float)
        running_max = closes.cummax()
        drawdowns = (closes - running_max) / running_max
        max_drawdown_pct = round(float(drawdowns.min()) * 100.0, 2)

        # Historical Value at Risk (loss magnitude expressed as positive % or negative return threshold)
        var_95 = round(float(np.percentile(returns, 5)) * 100.0, 2)
        var_99 = round(float(np.percentile(returns, 1)) * 100.0, 2)

        # Beta vs equal-weighted market proxy
        bench_returns = self._compute_benchmark_returns(lookback_days)
        stock_ret_series = pd.Series(df["ret"].values, index=df["dt"]).dropna()
        aligned = pd.concat([stock_ret_series.rename("stock"), bench_returns.rename("market")], axis=1).dropna()
        beta_val: Optional[float] = None
        if len(aligned) >= MIN_REQUIRED_CANDLES and float(aligned["market"].var(ddof=1)) > 1e-12:
            cov = float(aligned["stock"].cov(aligned["market"]))
            var_m = float(aligned["market"].var(ddof=1))
            beta_val = round(cov / var_m, 3)

        ann_vol_pct = round(ann_vol * 100.0, 2)
        daily_vol_pct = round(daily_vol * 100.0, 2)

        if ann_vol_pct >= 35.0 or abs(max_drawdown_pct) >= 25.0:
            risk_level = "HIGH"
        elif ann_vol_pct < 20.0 and abs(max_drawdown_pct) < 12.0:
            risk_level = "LOW"
        else:
            risk_level = "MEDIUM"

        start_date = str(df["dt"].iloc[0])
        end_date = str(df["dt"].iloc[-1])
        assumptions = {
            "window_start": start_date,
            "window_end": end_date,
            "trading_days_per_year": TRADING_DAYS_PER_YEAR,
            "risk_free_rate_annual_pct": round(RISK_FREE_RATE_ANNUAL * 100.0, 2),
            "var_method": "Historical Simulation (5th and 1st percentile daily returns; negative values represent loss thresholds)",
            "beta_benchmark": "Equal-weighted return index of available NSE sample stocks",
            "data_source": "PostgreSQL historical_prices (sample dataset)",
        }

        result = {
            "stock_id": stock["id"],
            "symbol": stock["symbol"],
            "company_name": stock["company_name"],
            "calculation_period_days": lookback_days,
            "data_points_used": data_points,
            "historical_volatility_daily_pct": daily_vol_pct,
            "annualized_volatility_pct": ann_vol_pct,
            "max_drawdown_pct": max_drawdown_pct,
            "sharpe_ratio": round(sharpe, 3),
            "beta": beta_val,
            "var_95_daily_pct": var_95,
            "var_99_daily_pct": var_99,
            "risk_level": risk_level,
            "benchmark_used": "Equal-Weighted Sample Market Proxy",
            "assumptions": assumptions,
            "calculated_at": now_iso,
            "is_sample_data": bool(stock["is_sample_data"]),
            "disclaimer": disclaimer,
        }

        self._persist_stock_risk(result)
        return result

    def analyze_portfolio_risk(self, portfolio_id: str, lookback_days: int = 90) -> Dict[str, Any]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute('SELECT id, "cashBalance" FROM portfolios WHERE id = %s;', (portfolio_id,))
                portfolio = cur.fetchone()
                if not portfolio:
                    raise ValueError(f"Portfolio {portfolio_id} not found")

                cur.execute(
                    """
                    SELECT ph."stockId", ph.quantity, ph."averageBuyPrice", s.symbol, s.sector, s."currentPrice"
                    FROM portfolio_holdings ph
                    JOIN stocks s ON ph."stockId" = s.id
                    WHERE ph."portfolioId" = %s AND ph.quantity > 0;
                    """,
                    (portfolio_id,),
                )
                holdings = cur.fetchall()
        finally:
            conn.close()

        cash_balance = float(portfolio["cashBalance"])
        now_iso = datetime.now().isoformat()
        disclaimer = "Educational portfolio risk estimation based on historical sample returns. Not investment advice."

        if not holdings:
            return {
                "portfolio_id": portfolio_id,
                "total_value": round(cash_balance, 2),
                "invested_value": 0.0,
                "cash_balance": round(cash_balance, 2),
                "concentration_score": 0.0,
                "diversification_score": 0.0,
                "portfolio_volatility_pct": 0.0,
                "portfolio_var_95_pct": 0.0,
                "portfolio_var_95_inr": 0.0,
                "risk_level": "LOW",
                "allocation_breakdown": [],
                "sector_exposure": {},
                "position_sizing_notes": ["Portfolio currently holds 100% virtual cash with zero equity exposure."],
                "assumptions": {"lookback_days": lookback_days, "note": "No active equity holdings found."},
                "calculated_at": now_iso,
                "disclaimer": disclaimer,
            }

        # Calculate market value & individual stock risk
        items = []
        invested_value = 0.0
        sector_totals: Dict[str, float] = {}
        stock_returns_map: Dict[str, pd.Series] = {}

        for h in holdings:
            mv = float(h["quantity"]) * float(h["currentPrice"])
            invested_value += mv
            sec = h["sector"]
            sector_totals[sec] = sector_totals.get(sec, 0.0) + mv

            stock_risk = self.analyze_stock_risk(h["stockId"], lookback_days=lookback_days)
            df_h = self.preprocessor.fetch_stock_history_from_db(stock_id=h["stockId"])
            if not df_h.empty and len(df_h) >= MIN_REQUIRED_CANDLES:
                df_h["dt"] = pd.to_datetime(df_h["date"]).dt.date
                df_h = df_h.sort_values("dt").drop_duplicates(subset=["dt"])
                stock_returns_map[h["symbol"]] = pd.Series(df_h["close"].pct_change().values, index=df_h["dt"]).dropna()

            items.append({"holding": h, "market_value": mv, "risk": stock_risk})

        total_value = invested_value + cash_balance
        hhi = 0.0
        sector_exposure: Dict[str, float] = {}
        for sec, val in sector_totals.items():
            sector_exposure[sec] = round((val / invested_value) * 100.0, 2) if invested_value > 0 else 0.0

        # Inverse-volatility weighting suggestion
        inv_vols = {}
        for it in items:
            vol = it["risk"].get("annualized_volatility_pct") or 25.0
            inv_vols[it["holding"]["symbol"]] = 1.0 / max(vol, 5.0)
        inv_vol_sum = sum(inv_vols.values()) or 1.0

        breakdown = []
        notes = []
        weights_by_symbol = {}

        for it in items:
            h = it["holding"]
            mv = it["market_value"]
            weight = (mv / invested_value) if invested_value > 0 else 0.0
            weight_pct = round(weight * 100.0, 2)
            hhi += (weight_pct ** 2)
            weights_by_symbol[h["symbol"]] = weight

            vol = it["risk"].get("annualized_volatility_pct")
            suggested_pct = round((inv_vols[h["symbol"]] / inv_vol_sum) * 100.0, 1)
            sizing_msg = (
                "Concentrated position (>40% of equity); consider trimming for risk parity."
                if weight_pct > 40.0
                else "Within balanced single-stock allocation threshold."
            )
            if weight_pct > 40.0:
                notes.append(f"{h['symbol']} represents {weight_pct}% of invested equity (inverse-volatility target ~{suggested_pct}%).")

            breakdown.append(
                {
                    "stock_id": h["stockId"],
                    "symbol": h["symbol"],
                    "sector": h["sector"],
                    "quantity": int(h["quantity"]),
                    "market_value": round(mv, 2),
                    "weight_pct": weight_pct,
                    "annualized_volatility_pct": vol,
                    "suggested_max_weight_pct": min(35.0, max(10.0, suggested_pct)),
                    "position_sizing_note": sizing_msg,
                }
            )

        concentration_score = round(min(100.0, hhi / 100.0), 2)
        diversification_score = round(max(0.0, 100.0 - concentration_score), 2)

        # Portfolio covariance-based volatility & VaR
        portfolio_vol_pct: Optional[float] = None
        portfolio_var_95_pct: Optional[float] = None
        portfolio_var_95_inr: Optional[float] = None

        if stock_returns_map:
            ret_df = pd.DataFrame(stock_returns_map).dropna()
            if len(ret_df) >= MIN_REQUIRED_CANDLES:
                cols = list(ret_df.columns)
                w_vec = np.array([weights_by_symbol.get(c, 0.0) for c in cols])
                port_ret_series = ret_df.values @ w_vec
                daily_p_vol = float(np.std(port_ret_series, ddof=1))
                portfolio_vol_pct = round(daily_p_vol * math.sqrt(TRADING_DAYS_PER_YEAR) * 100.0, 2)
                portfolio_var_95_pct = round(float(np.percentile(port_ret_series, 5)) * 100.0, 2)
                portfolio_var_95_inr = round(invested_value * (abs(portfolio_var_95_pct) / 100.0), 2)

        if not notes:
            notes.append(f"Portfolio diversification score is {diversification_score}/100 across {len(items)} holding(s).")

        p_risk_level = "MEDIUM"
        if portfolio_vol_pct is None:
            p_risk_level = "INSUFFICIENT_DATA"
        elif portfolio_vol_pct >= 30.0 or concentration_score >= 60.0:
            p_risk_level = "HIGH"
        elif portfolio_vol_pct < 18.0 and concentration_score < 35.0:
            p_risk_level = "LOW"

        result = {
            "portfolio_id": portfolio_id,
            "total_value": round(total_value, 2),
            "invested_value": round(invested_value, 2),
            "cash_balance": round(cash_balance, 2),
            "concentration_score": concentration_score,
            "diversification_score": diversification_score,
            "portfolio_volatility_pct": portfolio_vol_pct,
            "portfolio_var_95_pct": portfolio_var_95_pct,
            "portfolio_var_95_inr": portfolio_var_95_inr,
            "risk_level": p_risk_level,
            "allocation_breakdown": breakdown,
            "sector_exposure": sector_exposure,
            "position_sizing_notes": notes,
            "assumptions": {
                "lookback_days": lookback_days,
                "var_confidence": "95% 1-day Historical Simulation on current portfolio weights",
                "concentration_formula": "Herfindahl-Hirschman Index scaled 0-100",
            },
            "calculated_at": now_iso,
            "disclaimer": disclaimer,
        }

        self._persist_portfolio_risk(result)
        return result

    def _persist_stock_risk(self, res: Dict[str, Any]):
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO risk_analyses (
                        id, "stockId", "calculationPeriodDays", "dataPointsUsed",
                        "historicalVolatility", "annualizedVolatility", "maxDrawdown",
                        "sharpeRatio", beta, var95, var99, "riskLevel", "benchmarkUsed", assumptions, "calculatedAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW()
                    );
                    """,
                    (
                        res["stock_id"],
                        res["calculation_period_days"],
                        res["data_points_used"],
                        res["historical_volatility_daily_pct"],
                        res["annualized_volatility_pct"],
                        res["max_drawdown_pct"],
                        res["sharpe_ratio"],
                        res["beta"],
                        res["var_95_daily_pct"],
                        res["var_99_daily_pct"],
                        res["risk_level"],
                        res["benchmark_used"],
                        Json(res["assumptions"]),
                    ),
                )
                conn.commit()
        except Exception as e:
            logger.warning(f"Could not persist stock risk analysis: {e}")
        finally:
            conn.close()

    def _persist_portfolio_risk(self, res: Dict[str, Any]):
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO portfolio_risk_snapshots (
                        id, "portfolioId", "concentrationScore", "diversificationScore",
                        "portfolioVolatility", "portfolioVar95", "riskLevel",
                        "allocationBreakdown", "positionSizingNotes", assumptions, "calculatedAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW()
                    );
                    """,
                    (
                        res["portfolio_id"],
                        res["concentration_score"],
                        res["diversification_score"],
                        res["portfolio_volatility_pct"],
                        res["portfolio_var_95_pct"],
                        res["risk_level"],
                        Json(res["allocation_breakdown"]),
                        Json(res["position_sizing_notes"]),
                        Json(res["assumptions"]),
                    ),
                )
                conn.commit()
        except Exception as e:
            logger.warning(f"Could not persist portfolio risk snapshot: {e}")
        finally:
            conn.close()
