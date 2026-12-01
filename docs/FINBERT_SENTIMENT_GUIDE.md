# StockSense AI — FinBERT & Financial Sentiment Analysis Guide

## 1. Overview
Financial headlines and news stories contain subtle domain-specific signals that general-purpose sentiment models (like VADER or generic BERT) misclassify. For example:
- *"RBI raises interest rates"* $\rightarrow$ Bearish for equities, but generic NLP may label "raises" as positive.
- *"Company posts profit decline of 10%"* $\rightarrow$ Negative, even though the word "profit" appears.

StockSense AI implements **FinBERT** (`ProsusAI/finbert`), a BERT language model fine-tuned on financial communication datasets (Financial PhraseBank, earnings transcripts), paired with a deterministic financial lexicon fallback.

---

## 2. Architecture & Fallback Strategy

```mermaid
flowchart TD
    News["Financial News Text (Title + Summary)"] --> Router{"FinBERT Weights Available & Offline Mode?"}
    
    subgraph FinBERT_Inference ["Transformer Mode (FinBERT)"]
        Tokenizer["AutoTokenizer (WordPiece / 512 tokens)"]
        BERT["ProsusAI/finbert PyTorch Pipeline"]
        Softmax["Softmax Layer [Positive, Negative, Neutral]"]
    end
    
    subgraph Lexicon_Inference ["Deterministic Fallback Mode"]
        Negation["Contextual Negation & Phrase Matching"]
        Keywords["Financial Keyword Domain Scorer"]
        Norm["Ratio Normalization"]
    end
    
    Router -->|Online / Cached| Tokenizer
    Tokenizer --> BERT --> Softmax
    Router -->|Offline / Zero-Cost| Negation
    Negation --> Keywords --> Norm
    
    Softmax --> Compound["Compound Score Calculation: (Positive - Negative)"]
    Norm --> Compound
    
    Compound --> Stance{"Compound Score Threshold"}
    Stance -->|Score >= +0.15| Pos["POSITIVE"]
    Stance -->|Score <= -0.15| Neg["NEGATIVE"]
    Stance -->|-0.15 < Score < +0.15| Neu["NEUTRAL"]
```

---

## 3. Mathematical Scoring
1. **Class Probabilities:** $P(\text{Positive})$, $P(\text{Negative})$, $P(\text{Neutral})$ such that $\sum P = 1.0$.
2. **Compound Sentiment Score ($S$):**
   $$S = P(\text{Positive}) - P(\text{Negative}) \quad \in [-1.0, +1.0]$$
3. **Threshold Classification:**
   - **POSITIVE:** $S \ge +0.15$
   - **NEGATIVE:** $S \le -0.15$
   - **NEUTRAL:** $-0.15 < S < +0.15$

---

## 4. API Endpoints
- `POST /api/ai/sentiment/analyze`: Classifies any user-submitted financial headline.
- `GET /api/ai/sentiment/news`: Retrieves catalog articles enriched with sentiment scores.
