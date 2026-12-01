# StockSense AI — Multi-Factor AI Recommendation Engine Guide

## 1. Overview
The StockSense AI Recommendation Engine rejects "black box" trading signals. Instead, it aggregates three independent dimensions of quantitative and qualitative data to produce an explainable educational stance:
1. **Technical Momentum (40% Weight):** RSI, MACD histogram, Moving Average crossovers.
2. **Machine Learning Price Projection (40% Weight):** Next-day predicted return from XGBoost Regressor.
3. **Financial News Sentiment (20% Weight):** Average compound sentiment score from recent news articles.

```mermaid
flowchart TD
    subgraph Factors ["Multi-Factor Synthesis"]
        Tech["1. Technical Momentum (RSI, MACD, SMA Crossover) [Weight: 40%]"]
        ML["2. ML Price Prediction (XGBoost Return %) [Weight: 40%]"]
        Sent["3. News Sentiment (FinBERT Compound Score) [Weight: 20%]"]
    end

    Tech --> Composite["Composite Score: S = 0.4(Tech) + 0.4(ML) + 0.2(Sent)"]
    ML --> Composite
    Sent --> Composite

    Composite --> Decision{"Classification Thresholds"}
    Decision -->|S >= +0.20| Bullish["BULLISH"]
    Decision -->|S <= -0.20| Bearish["BEARISH"]
    Decision -->|-0.20 < S < +0.20| Neutral["NEUTRAL"]
```

---

## 2. Factor Scoring Formulations

### 1. Technical Momentum Score ($F_{\text{tech}} \in [-1.0, 1.0]$)
- **RSI Factor:**
  - $RSI \in [45, 65]$: Bullish bias ($+0.5$ to $+0.8$).
  - $RSI > 75$: Overbought caution ($-0.3$).
  - $RSI < 30$: Oversold rebound potential ($+0.4$).
- **Moving Average Factor:**
  - $SMA_{10} > SMA_{20}$: Golden crossover alignment ($+0.5$).
  - $SMA_{10} < SMA_{20}$: Death cross pressure ($-0.5$).
- **MACD Momentum:**
  - $MACD_{\text{hist}} > 0$: Accelerating upward momentum ($+0.5$).
  - $MACD_{\text{hist}} < 0$: Decelerating momentum ($-0.5$).
- Normalization: $F_{\text{tech}} = \text{clip}\left(\frac{\text{sum of signals}}{3.0}, -1.0, 1.0\right)$.

### 2. Machine Learning Prediction Score ($F_{\text{ml}} \in [-1.0, 1.0]$)
- Predicted Return: $R_{\text{pred}} = \frac{P_{\text{pred}} - P_{\text{curr}}}{P_{\text{curr}}} \times 100\%$
- Normalized Score: $F_{\text{ml}} = \text{clip}\left(\frac{R_{\text{pred}}}{2.0\%}, -1.0, 1.0\right)$
  - A $+2\%$ projected gain saturates the factor at $+1.0$.

### 3. Sentiment Factor Score ($F_{\text{sent}} \in [-1.0, 1.0]$)
- Average compound sentiment of the 5 most recent articles referencing the stock:
  $$F_{\text{sent}} = \frac{1}{k} \sum_{i=1}^{k} S_i$$

---

## 3. Composite Calculation & Classification
$$\text{Composite Score } S = 0.40 \cdot F_{\text{tech}} + 0.40 \cdot F_{\text{ml}} + 0.20 \cdot F_{\text{sent}}$$

- **BULLISH:** $S \ge +0.20$
- **BEARISH:** $S \le -0.20$
- **NEUTRAL:** $-0.20 < S < +0.20$

**Confidence Score:** Derived from the margin of conviction:
$$\text{Confidence} = \min\left(1.0, 0.50 + 0.50 \cdot |S|\right)$$
