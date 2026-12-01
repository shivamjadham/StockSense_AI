import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from typing import Dict, Any, Optional
from datetime import datetime

class ModelEvaluator:
    @staticmethod
    def evaluate(
        y_true: np.ndarray, 
        y_pred: np.ndarray, 
        y_prev: Optional[np.ndarray] = None
    ) -> Dict[str, Any]:
        """
        Computes regression and directional accuracy metrics.
        """
        mae = float(mean_absolute_error(y_true, y_pred))
        mse = float(mean_squared_error(y_true, y_pred))
        rmse = float(np.sqrt(mse))
        r2 = float(r2_score(y_true, y_pred))

        directional_acc = None
        if y_prev is not None and len(y_prev) == len(y_true):
            actual_direction = np.sign(y_true - y_prev)
            pred_direction = np.sign(y_pred - y_prev)
            correct_directions = np.sum(actual_direction == pred_direction)
            directional_acc = round(float((correct_directions / len(y_true)) * 100), 2)

        return {
            "mae": round(mae, 4),
            "mse": round(mse, 4),
            "rmse": round(rmse, 4),
            "r2": round(r2, 4),
            "directional_accuracy": directional_acc,
            "evaluated_at": datetime.now().isoformat()
        }
