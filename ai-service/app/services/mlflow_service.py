from typing import Dict, Any, List
import psycopg2
from psycopg2.extras import RealDictCursor
from app.config import settings


class MlflowService:
    """Manages local MLflow run comparisons and active production model promotion."""

    def list_experiments(self, limit: int = 30) -> Dict[str, Any]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT r.id, r."modelId", m.name as model_name, m.algorithm,
                           r."mlflowRunId", r."mlflowExperimentId", r."experimentName",
                           r."modelVersion", r."artifactUri", r."metricsSnapshot",
                           r."paramsSnapshot", r."isActiveProduction", r."createdAt"
                    FROM mlflow_run_records r
                    JOIN ml_models m ON r."modelId" = m.id
                    ORDER BY r."createdAt" DESC
                    LIMIT %s;
                    """,
                    (limit,),
                )
                runs = cur.fetchall()
                cur.execute('SELECT id, name, algorithm, version, "isActive" FROM ml_models ORDER BY name ASC;')
                models = cur.fetchall()
        finally:
            conn.close()

        return {
            "experiment_name": settings.MLFLOW_EXPERIMENT_NAME,
            "tracking_uri": settings.MLFLOW_TRACKING_URI,
            "runs": runs,
            "models": models,
        }

    def activate_model(self, model_id: str) -> Dict[str, Any]:
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("SELECT id, name FROM ml_models WHERE id = %s;", (model_id,))
                model = cur.fetchone()
                if not model:
                    raise ValueError(f"Model {model_id} not found")

                cur.execute('UPDATE mlflow_run_records SET "isActiveProduction" = false;')
                cur.execute(
                    """
                    UPDATE mlflow_run_records SET "isActiveProduction" = true
                    WHERE id = (
                        SELECT id FROM mlflow_run_records WHERE "modelId" = %s ORDER BY "createdAt" DESC LIMIT 1
                    );
                    """,
                    (model_id,),
                )
                cur.execute('UPDATE ml_models SET "isActive" = true, "updatedAt" = NOW() WHERE id = %s;', (model_id,))
                conn.commit()
                return {"status": "activated", "model_id": model["id"], "model_name": model["name"]}
        finally:
            conn.close()
