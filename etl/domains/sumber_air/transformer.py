from etl.core.base_transformer import BaseTransformer
import pandas as pd

class SumberAirTransformer(BaseTransformer):
    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        df = super().transform(df)
        return df
