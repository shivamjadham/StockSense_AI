import pandas as pd
import numpy as np
from typing import Tuple, List, Dict, Any
from app.core.logging import logger

FEATURE_COLUMNS = [
    'returns_1d',
    'returns_5d',
    'sma_10',
    'sma_20',
    'ema_12',
    'ema_26',
    'macd',
    'macd_signal',
    'macd_hist',
    'rsi_14',
    'bb_upper',
    'bb_lower',
    'bb_width',
    'volatility_10d',
    'volume_ratio',
    'lag_close_1',
    'lag_close_2',
    'lag_close_3'
]

class FeatureEngineeringService:
    def calculate_technical_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Computes 15+ quantitative indicators and features strictly using past/current observations.
        Target 'target_close' is shifted backward (-1) to represent next trading day's close.
        """
        if len(df) < 25:
            logger.warning(f"Dataframe has only {len(df)} rows. Indicator calculations may have high NaN density.")

        data = df.copy()

        # 1. Price Returns & Lags
        data['returns_1d'] = data['close'].pct_change(1)
        data['returns_5d'] = data['close'].pct_change(5)
        data['lag_close_1'] = data['close'].shift(1)
        data['lag_close_2'] = data['close'].shift(2)
        data['lag_close_3'] = data['close'].shift(3)

        # 2. Moving Averages
        data['sma_10'] = data['close'].rolling(window=10, min_periods=5).mean()
        data['sma_20'] = data['close'].rolling(window=20, min_periods=10).mean()
        data['ema_12'] = data['close'].ewm(span=12, adjust=False).mean()
        data['ema_26'] = data['close'].ewm(span=26, adjust=False).mean()

        # 3. MACD
        data['macd'] = data['ema_12'] - data['ema_26']
        data['macd_signal'] = data['macd'].ewm(span=9, adjust=False).mean()
        data['macd_hist'] = data['macd'] - data['macd_signal']

        # 4. Relative Strength Index (RSI - 14 period)
        delta = data['close'].diff()
        gain = (delta.where(delta > 0, 0.0)).rolling(window=14, min_periods=7).mean()
        loss = (-delta.where(delta < 0, 0.0)).rolling(window=14, min_periods=7).mean()
        rs = gain / (loss + 1e-9)
        data['rsi_14'] = 100 - (100 / (1 + rs))

        # 5. Bollinger Bands (20 period, 2 std dev)
        rolling_std_20 = data['close'].rolling(window=20, min_periods=10).std()
        data['bb_upper'] = data['sma_20'] + (rolling_std_20 * 2)
        data['bb_lower'] = data['sma_20'] - (rolling_std_20 * 2)
        data['bb_width'] = (data['bb_upper'] - data['bb_lower']) / (data['sma_20'] + 1e-9)

        # 6. Volatility & Volume
        data['volatility_10d'] = data['returns_1d'].rolling(window=10, min_periods=5).std()
        vol_sma_20 = data['volume'].rolling(window=20, min_periods=5).mean()
        data['volume_ratio'] = data['volume'] / (vol_sma_20 + 1e-9)

        # 7. Prediction Target: Next Day Close (Shift -1)
        data['target_close'] = data['close'].shift(-1)

        return data

    def extract_features_and_target(self, df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
        featured = self.calculate_technical_features(df)
        # Drop rows where target or critical features are NaN
        clean_df = featured.dropna(subset=FEATURE_COLUMNS + ['target_close']).reset_index(drop=True)
        X = clean_df[FEATURE_COLUMNS]
        y = clean_df['target_close']
        return X, y

    def extract_latest_features(self, df: pd.DataFrame) -> Dict[str, float]:
        """
        Computes features for the latest available date to generate inference for the next day.
        """
        featured = self.calculate_technical_features(df)
        latest_row = featured.iloc[-1]
        feature_dict = {}
        for col in FEATURE_COLUMNS:
            val = float(latest_row[col])
            feature_dict[col] = 0.0 if np.isnan(val) else round(val, 4)
        return feature_dict
