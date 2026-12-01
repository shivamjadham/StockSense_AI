import pandas as pd
import numpy as np
import psycopg2
from psycopg2.extras import RealDictCursor
from typing import Tuple, List, Dict, Any, Optional
from app.config import settings
from app.core.logging import logger

class DataPreprocessor:
    def __init__(self, db_url: Optional[str] = None):
        self.db_url = db_url or settings.DATABASE_URL

    def get_db_connection(self):
        return psycopg2.connect(self.db_url)

    def fetch_stock_history_from_db(self, stock_id: Optional[str] = None, symbol: Optional[str] = None) -> pd.DataFrame:
        conn = self.get_db_connection()
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                if symbol and not stock_id:
                    cur.execute("SELECT id FROM stocks WHERE symbol = %s", (symbol.upper(),))
                    res = cur.fetchone()
                    if not res:
                        raise ValueError(f"Stock with symbol {symbol} not found in database")
                    stock_id = res['id']

                query = """
                    SELECT 
                        hp.id,
                        hp."stockId" as stock_id,
                        s.symbol,
                        hp.date,
                        hp.open,
                        hp.high,
                        hp.low,
                        hp.close,
                        hp.volume,
                        s."changePercent" as change_percent,
                        s."isSampleData" as is_sample_data
                    FROM historical_prices hp
                    JOIN stocks s ON hp."stockId" = s.id
                    WHERE hp."stockId" = %s
                    ORDER BY hp.date ASC;
                """
                cur.execute(query, (stock_id,))
                rows = cur.fetchall()
                if not rows:
                    logger.warning(f"No historical prices found for stock {stock_id} / {symbol}")
                    return pd.DataFrame()

                df = pd.DataFrame(rows)
                return self.clean_historical_data(df)
        finally:
            conn.close()

    def fetch_all_stocks(self) -> List[Dict[str, Any]]:
        conn = self.get_db_connection()
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("SELECT id, symbol, \"companyName\" as company_name, \"currentPrice\" as current_price, sector FROM stocks ORDER BY symbol ASC;")
                return cur.fetchall()
        finally:
            conn.close()

    def clean_historical_data(self, df: pd.DataFrame) -> pd.DataFrame:
        if df.empty:
            return df

        df = df.copy()
        # Convert date to datetime
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values(by='date').reset_index(drop=True)

        # Ensure numeric columns
        numeric_cols = ['open', 'high', 'low', 'close', 'volume']
        for col in numeric_cols:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors='coerce')

        # Drop duplicates on date
        df = df.drop_duplicates(subset=['date']).reset_index(drop=True)

        # Handle missing values: forward fill then backward fill
        df[numeric_cols] = df[numeric_cols].ffill().bfill()

        # Sanity check: low <= high and close > 0
        df = df[(df['high'] >= df['low']) & (df['close'] > 0)].reset_index(drop=True)

        return df

    def chronological_train_test_split(
        self, 
        df: pd.DataFrame, 
        split_ratio: float = 0.8
    ) -> Tuple[pd.DataFrame, pd.DataFrame]:
        """
        Chronological split for time-series data.
        NEVER randomly shuffle time-series data to avoid look-ahead data leakage.
        """
        n = len(df)
        split_idx = int(n * split_ratio)
        train_df = df.iloc[:split_idx].copy().reset_index(drop=True)
        test_df = df.iloc[split_idx:].copy().reset_index(drop=True)
        return train_df, test_df
