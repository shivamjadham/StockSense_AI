# StockSense AI — Model Training Guide

## 1. Overview
The StockSense AI Level 3 machine learning pipeline trains three distinct algorithms to balance interpretability, ensemble robustness, and non-linear predictive power.

---

## 2. Algorithm Comparison

```mermaid
flowchart TD
    subgraph Input_Features ["18 Technical & Momentum Features"]
        Feats["Price Lags, Moving Averages, RSI, MACD, Bollinger Bands, Volatility"]
    end

    subgraph Models ["Model Training Pipeline"]
        LR["1. Linear Regression Baseline (OLS)"]
        RF["2. Random Forest Regressor (100 Trees)"]
        XGB["3. XGBoost Regressor (120 Boosted Trees)"]
    end

    subgraph Persistence ["Model Storage & PostgreSQL Tracking"]
        Artifacts[".joblib Artifacts in ai-service/models/"]
        DB_Registry["ml_models & model_evaluations tables"]
    end

    Feats --> LR
    Feats --> RF
    Feats --> XGB
    LR --> Artifacts
    RF --> Artifacts
    XGB --> Artifacts
    LR --> DB_Registry
    RF --> DB_Registry
    XGB --> DB_Registry
```

### 1. Linear Regression Baseline (OLS)
- **Mathematical Form:** $y = \beta_0 + \sum_{i=1}^{p} \beta_i X_i + \epsilon$
- **Characteristics:** Fast, fully convex optimization, transparent coefficients.
- **Role:** Serves as the benchmark baseline against which non-linear ensemble models are measured.

### 2. Random Forest Regressor
- **Architecture:** Ensemble of 100 decision trees (`n_estimators=100`, `max_depth=10`, `min_samples_split=4`).
- **Characteristics:** Bagging (bootstrap aggregation) reduces variance without increasing bias. Non-linear splits capture threshold dynamics (e.g. RSI > 70 combined with high volume).
- **Parallelism:** Utilizes multi-threading (`n_jobs=-1`).

### 3. XGBoost Regressor
- **Architecture:** Gradient Boosted Decision Trees (`n_estimators=120`, `max_depth=5`, `learning_rate=0.05`, `subsample=0.8`).
- **Objective Function:** $\mathcal{L}(\theta) = \sum_{i} l(\hat{y}_i, y_i) + \sum_{k} \left(\gamma T_k + \frac{1}{2} \lambda \|w_k\|^2\right)$
- **Characteristics:** Second-order Taylor expansion of the loss function, $L_1/L_2$ regularization to prevent overfitting on noisy market data, and adaptive shrinkage.
- **Default Production Model:** Serves as the primary production engine for `/api/ai/predict` and SHAP explainability.

---

## 3. Retraining Procedure
Retraining can be triggered dynamically via:
1. **Frontend Button:** "Retrain Models" in `/ai-predictions`.
2. **REST API Endpoint:** `POST /api/ai/train` (authenticated).
3. **CLI Script:**
   ```bash
   cd ai-service && PYTHONPATH=. .venv/bin/python -c "from app.services.model_trainer import ModelTrainerService; print(ModelTrainerService().train_all_models())"
   ```
