# StockSense AI — SHAP Feature Explainability Guide

## 1. Overview
A common criticism of machine learning in finance is that complex models (like XGBoost and Random Forests) act as "black boxes." Users and portfolio managers cannot see why a specific price was predicted.

StockSense AI implements **SHAP (SHapley Additive exPlanations)** via `TreeExplainer` to provide mathematically exact, cooperative game-theoretic feature attributions for every individual stock prediction.

---

## 2. Mathematical Foundation: Shapley Values
Rooted in cooperative game theory (Lloyd Shapley, Nobel Memorial Prize), the Shapley value divides the "payout" (model prediction) among the "players" (features):

$$\phi_i(v) = \sum_{S \subseteq N \setminus \{i\}} \frac{|S|! (|N| - |S| - 1)!}{|N|!} \left( v(S \cup \{i\}) - v(S) \right)$$

### Additive Feature Attribution Property
The sum of all feature contributions plus the baseline expected value exactly equals the model prediction $\hat{y}$:

$$\hat{y} = \mathbb{E}[y] + \sum_{i=1}^{M} \phi_i$$

Where:
- $\mathbb{E}[y]$ (`base_value`): The average expected prediction across the entire training dataset.
- $\phi_i$ (`shap_value`): The exact contribution of feature $i$ pushing the prediction above or below the baseline.

---

## 3. TreeExplainer Implementation
In `ShapExplainabilityService` (`ai-service/app/services/shap_service.py`):
1. **TreeExplainer Construction:** Built directly on the trained `XGBRegressor` or `RandomForestRegressor` tree structure:
   ```python
   explainer = shap.TreeExplainer(model)
   shap_values = explainer.shap_values(X_sample)
   ```
2. **Top Contributors Ranking:** Features are sorted by $|\phi_i|$ to identify the primary upward and downward drivers:
   - **Positive Impact ($\phi_i > 0$):** Pushes the projected price above the baseline (e.g. strong 20-day SMA, oversold RSI).
   - **Negative Impact ($\phi_i < 0$):** Pushes the projected price down (e.g. high volatility, deteriorating MACD).
3. **Database Persistence:** Persisted in `shap_explanations` table and rendered as interactive horizontal bar charts on the `/ai-predictions` frontend page.
