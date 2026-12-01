# StockSense AI — Data Preprocessing & Leakage Prevention Guide

## 1. Overview
In quantitative finance and machine learning, **data leakage** is the single most common cause of models that perform artificially well during backtesting but fail completely in live markets. This guide documents the exact preprocessing methodology implemented in `DataPreprocessor` (`ai-service/app/services/data_preprocessor.py`).

---

## 2. Temporal Ordering & Chronological Splitting
Traditional ML algorithms often rely on `train_test_split(shuffle=True)`. In financial time series, random shuffling leaks future information into past training samples:
- **Random K-Fold Cross Validation:** **STRICTLY PROHIBITED** for time series.
- **Chronological Split:** Data is strictly ordered by date $t_1, t_2, \dots, t_n$.
  - The first 80% represents the training window $[t_1 \dots t_{0.8n}]$.
  - The final 20% represents the out-of-sample testing window $[t_{0.8n+1} \dots t_n]$.

```mermaid
flowchart LR
    subgraph Dataset ["Historical OHLCV Time Series"]
        Train["Training Window (First 80% Chronological)"]
        Test["Out-of-Sample Test Window (Final 20%)"]
    end
    Train -->|Fit Model| ML["Model Training"]
    Test -->|Out-of-Sample Evaluation| Eval["Metrics (MAE, RMSE, R², DirAcc)"]
```

---

## 3. Data Cleaning & Integrity Rules
The `DataPreprocessor.clean_historical_data` pipeline executes the following checks:
1. **Datetime Parsing & Chronological Sort:** Converts date strings to `pd.Timestamp` and sorts ascending (`df.sort_values('date', ascending=True)`).
2. **Missing Value Imputation:**
   - Drops rows missing critical OHLC values.
   - Forward-fills (`ffill`) missing volume or technical indicators.
3. **Outlier Filtering & Sanity Checks:**
   - Asserts $\text{high} \ge \text{open}$, $\text{high} \ge \text{close}$, $\text{low} \le \text{open}$, $\text{low} \le \text{close}$.
   - Volume non-negative: $\text{volume} \ge 0$.
4. **Minimum Sequence Threshold:**
   - Any stock with fewer than 30 historical trading candles is excluded from the consolidated training matrix to ensure meaningful rolling window calculations.
