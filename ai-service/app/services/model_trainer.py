import os
import joblib
import psycopg2
from psycopg2.extras import RealDictCursor, Json
import numpy as np
import pandas as pd
from typing import Dict, Any, List
from datetime import datetime

from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from xgboost import XGBRegressor

from app.config import settings
from app.core.logging import logger
from app.services.data_preprocessor import DataPreprocessor
from app.services.feature_engineering import FeatureEngineeringService, FEATURE_COLUMNS
from app.services.model_evaluator import ModelEvaluator

class ModelTrainerService:
    def __init__(self):
        self.preprocessor = DataPreprocessor()
        self.feature_service = FeatureEngineeringService()
        self.evaluator = ModelEvaluator()
        os.makedirs(settings.MODEL_DIR, exist_ok=True)

    def train_all_models(self) -> List[Dict[str, Any]]:
        """
        Gathers historical price data across all stocks in database,
        computes features, splits chronologically, trains LR, RF, and XGBoost,
        persists artifacts and records metrics in PostgreSQL.
        """
        logger.info("Starting multi-model training pipeline on stocksense_level3_db data...")
        stocks = self.preprocessor.fetch_all_stocks()
        if not stocks:
            raise ValueError("No stocks found in database to train on.")

        all_X_list = []
        all_y_list = []

        for stock in stocks:
            try:
                df = self.preprocessor.fetch_stock_history_from_db(stock_id=stock['id'])
                if len(df) >= 30:
                    X, y = self.feature_service.extract_features_and_target(df)
                    if not X.empty:
                        all_X_list.append(X)
                        all_y_list.append(y)
            except Exception as e:
                logger.warn(f"Could not extract features for stock {stock['symbol']}: {e}")

        if not all_X_list:
            raise ValueError("Insufficient feature data extracted across all stocks.")

        # Combine datasets
        combined_X = pd.concat(all_X_list, axis=0).reset_index(drop=True)
        combined_y = pd.concat(all_y_list, axis=0).reset_index(drop=True)

        logger.info(f"Consolidated training matrix shape: {combined_X.shape}")

        # Chronological train/test split (80% train, 20% test)
        n = len(combined_X)
        split_idx = int(n * 0.8)
        X_train, X_test = combined_X.iloc[:split_idx], combined_X.iloc[split_idx:]
        y_train, y_test = combined_y.iloc[:split_idx], combined_y.iloc[split_idx:]

        # Previous day close for directional accuracy calculation
        y_test_prev = X_test['lag_close_1'].values

        model_specs = [
            {
                "name": "Linear Regression Baseline",
                "algorithm": "linear_regression",
                "version": "1.0.0",
                "description": "Ordinary Least Squares baseline regression model predicting next-day close price.",
                "model": LinearRegression(),
                "filename": "linear_regression_v1.joblib"
            },
            {
                "name": "Random Forest Regressor",
                "algorithm": "random_forest",
                "version": "1.0.0",
                "description": "Ensemble of 100 decision trees with feature bootstrap aggregation.",
                "model": RandomForestRegressor(n_estimators=100, max_depth=10, min_samples_split=4, random_state=42, n_jobs=-1),
                "filename": "random_forest_v1.joblib"
            },
            {
                "name": "XGBoost Regressor",
                "algorithm": "xgboost",
                "version": "1.0.0",
                "description": "Gradient boosted decision trees optimized with regularized objective function.",
                "model": XGBRegressor(n_estimators=120, max_depth=5, learning_rate=0.05, subsample=0.8, random_state=42, n_jobs=-1),
                "filename": "xgboost_v1.joblib"
            }
        ]

        results = []

        for spec in model_specs:
            logger.info(f"Training {spec['name']}...")
            clf = spec['model']
            clf.fit(X_train, y_train)

            # Evaluate
            preds = clf.predict(X_test)
            metrics = self.evaluator.evaluate(y_test.values, preds, y_test_prev)

            # Save artifact
            artifact_path = os.path.join(settings.MODEL_DIR, spec['filename'])
            joblib.dump(clf, artifact_path)
            logger.info(f"Saved artifact to {artifact_path}")

            # Persist to PostgreSQL (stocksense_level3_db)
            self._persist_model_and_evaluation(spec, metrics, artifact_path, len(combined_X))

            results.append({
                "model_name": spec["name"],
                "algorithm": spec["algorithm"],
                "version": spec["version"],
                "mae": metrics["mae"],
                "mse": metrics["mse"],
                "rmse": metrics["rmse"],
                "r2": metrics["r2"],
                "directional_accuracy": metrics["directional_accuracy"],
                "dataset_size": len(combined_X),
                "train_split_ratio": 0.8,
                "evaluated_at": metrics["evaluated_at"]
            })

        logger.info(f"Successfully trained and registered {len(results)} models.")
        return results

    def _persist_model_and_evaluation(self, spec: Dict[str, Any], metrics: Dict[str, Any], artifact_path: str, dataset_size: int):
        conn = self.preprocessor.get_db_connection()
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                # Upsert MlModel
                upsert_model_query = """
                    INSERT INTO ml_models (id, name, algorithm, version, "targetVariable", description, "artifactPath", "isActive", metadata, "createdAt", "updatedAt")
                    VALUES (gen_random_uuid(), %s, %s, %s, 'close_price', %s, %s, true, %s, NOW(), NOW())
                    ON CONFLICT (name) DO UPDATE 
                    SET version = EXCLUDED.version,
                        "artifactPath" = EXCLUDED."artifactPath",
                        metadata = EXCLUDED.metadata,
                        "updatedAt" = NOW()
                    RETURNING id;
                """
                metadata = Json({"features": FEATURE_COLUMNS, "hyperparameters": str(spec['model'].get_params())})
                cur.execute(upsert_model_query, (spec['name'], spec['algorithm'], spec['version'], spec['description'], artifact_path, metadata))
                model_id = cur.fetchone()['id']

                # Insert ModelEvaluation
                insert_eval_query = """
                    INSERT INTO model_evaluations (id, "modelId", horizon, mae, mse, rmse, r2, "directionalAccuracy", "datasetSize", "trainSplitRatio", "evaluatedAt")
                    VALUES (gen_random_uuid(), %s, 'ONE_DAY', %s, %s, %s, %s, %s, %s, 0.8, NOW());
                """
                cur.execute(insert_eval_query, (
                    model_id, 
                    metrics['mae'], 
                    metrics['mse'], 
                    metrics['rmse'], 
                    metrics['r2'], 
                    metrics['directional_accuracy'], 
                    dataset_size
                ))

                conn.commit()
        finally:
            conn.close()
