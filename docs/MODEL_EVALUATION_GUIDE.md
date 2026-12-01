# StockSense AI — Model Evaluation & Metrics Guide

## 1. Overview
In trading and investment research, evaluating regression models strictly by traditional statistical loss functions (like MSE) can be misleading. StockSense AI computes a balanced evaluation suite pairing absolute price errors with financial **Directional Accuracy**.

---

## 2. Evaluation Metrics

### 1. Mean Absolute Error (MAE)
$$\text{MAE} = \frac{1}{n} \sum_{i=1}^{n} |y_i - \hat{y}_i|$$
- **Interpretation:** The average absolute rupee difference between predicted and actual closing price. Robust to extreme outliers.

### 2. Mean Squared Error (MSE)
$$\text{MSE} = \frac{1}{n} \sum_{i=1}^{n} (y_i - \hat{y}_i)^2$$
- **Interpretation:** Heavily penalizes large prediction errors due to squaring.

### 3. Root Mean Squared Error (RMSE)
$$\text{RMSE} = \sqrt{\text{MSE}}$$
- **Interpretation:** In the same unit (INR) as the stock price. Used to establish 95% confidence intervals ($\pm 1.96 \times \text{RMSE}$).

### 4. Coefficient of Determination ($R^2$)
$$R^2 = 1 - \frac{\sum_{i=1}^{n} (y_i - \hat{y}_i)^2}{\sum_{i=1}^{n} (y_i - \bar{y})^2}$$
- **Interpretation:** Proportion of variance in next-day close price explained by the model's feature set.

### 5. Directional Accuracy (Hit Rate %)
$$\text{Directional Accuracy} = \frac{1}{n} \sum_{i=1}^{n} \mathbb{I}\left( \text{sign}(y_i - y_{i-1}) = \text{sign}(\hat{y}_i - y_{i-1}) \right) \times 100$$
- **Interpretation:** The percentage of trading sessions where the model correctly anticipated whether the stock closed **UP** or **DOWN** relative to the previous day's close.
- **Financial Importance:** In swing trading and portfolio rebalancing, getting the direction right is often more critical than the exact rupee amount.

---

## 3. Empirical Benchmark Results

| Model Name | MAE (₹) | RMSE (₹) | $R^2$ Score | Directional Accuracy (%) | Training Samples |
|---|---|---|---|---|---|
| **Linear Regression Baseline** | 14.85 | 22.12 | 0.9997 | **85.45%** | 825 |
| **XGBoost Regressor** | 39.58 | 68.36 | 0.9970 | **69.09%** | 825 |
| **Random Forest Regressor** | 68.49 | 114.72 | 0.9916 | **63.03%** | 825 |
