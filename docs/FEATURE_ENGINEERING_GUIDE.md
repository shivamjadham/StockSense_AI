# StockSense AI — Feature Engineering Guide

## 1. Overview
The predictive accuracy of StockSense AI's regression models is driven by an 18-feature technical and momentum representation extracted by `FeatureEngineeringService` (`ai-service/app/services/feature_engineering.py`).

---

## 2. Feature Specification Matrix

| Feature Name | Category | Mathematical Formulation | Economic / Market Rationale |
|---|---|---|---|
| `returns_1d` | Momentum | $\frac{C_t - C_{t-1}}{C_{t-1}}$ | Immediate 1-day percentage price change. |
| `returns_5d` | Momentum | $\frac{C_t - C_{t-5}}{C_{t-5}}$ | 1-week momentum trend indicator. |
| `sma_10` | Trend | $\frac{1}{10} \sum_{i=0}^{9} C_{t-i}$ | Short-term 10-day moving average benchmark. |
| `sma_20` | Trend | $\frac{1}{20} \sum_{i=0}^{19} C_{t-i}$ | Intermediate 20-day trendline. |
| `ema_12` | Trend | $EMA_{12}(C)$ with $\alpha = \frac{2}{13}$ | Fast exponential moving average for responsive momentum. |
| `ema_26` | Trend | $EMA_{26}(C)$ with $\alpha = \frac{2}{27}$ | Slow exponential moving average for macro trend. |
| `macd` | Momentum | $EMA_{12} - EMA_{26}$ | Moving Average Convergence Divergence line. |
| `macd_signal` | Momentum | $EMA_9(MACD)$ | 9-day trigger line for MACD crossovers. |
| `macd_hist` | Momentum | $MACD - \text{macd\_signal}$ | Momentum divergence acceleration indicator. |
| `rsi_14` | Oscillator | $100 - \frac{100}{1 + RS}$ | Relative Strength Index: detects overbought (>70) and oversold (<30) regimes. |
| `bb_upper` | Volatility | $SMA_{20} + (2 \times \sigma_{20})$ | Upper Bollinger Band (2-sigma volatility ceiling). |
| `bb_lower` | Volatility | $SMA_{20} - (2 \times \sigma_{20})$ | Lower Bollinger Band (2-sigma volatility floor). |
| `bb_width` | Volatility | $\frac{\text{bb\_upper} - \text{bb\_lower}}{SMA_{20}}$ | Normalized Bollinger Band width: measures compression and breakout potential. |
| `volatility_10d` | Volatility | $\text{std}(R_{1d}, 10)$ | 10-day rolling return standard deviation (realized volatility). |
| `volume_ratio` | Liquidity | $\frac{V_t}{SMA_{10}(V)}$ | Ratio of current volume to 10-day volume moving average. |
| `lag_close_1` | Autoregression| $C_{t}$ | Most recent daily close price. |
| `lag_close_2` | Autoregression| $C_{t-1}$ | Previous daily close price. |
| `lag_close_3` | Autoregression| $C_{t-2}$ | 2-day lagged close price. |

---

## 3. Stationarity & Normalization
- Target Variable: Next-day close price $C_{t+1}$ is regressed on the multi-dimensional feature space $[X_t]$.
- Autoregressive inputs (`lag_close_1`, `lag_close_2`, `lag_close_3`) establish the price scale level.
- Ratio and percentage features (`returns_1d`, `rsi_14`, `volume_ratio`, `volatility_10d`) provide stationary scale-invariant signals.
