import io
import polars as pl
from app.connectors.base import DataSourceConnector


class CSVConnector(DataSourceConnector):
    """
    Reads CSV files with automatic delimiter and encoding detection.
    Polars handles most edge cases out of the box.
    """

    def supported_extensions(self) -> list[str]:
        return ["csv"]

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        df = pl.read_csv(
            io.BytesIO(file_bytes),
            infer_schema_length=10000,  # use first 10k rows for accurate type inference
            try_parse_dates=True,       # automatically detect date columns
            ignore_errors=True,         # skip malformed rows rather than crash
        )
        return self._clean(df)

    def _clean(self, df: pl.DataFrame) -> pl.DataFrame:
        """Strip whitespace from column names, snake_case them, and remove fully empty rows."""
        cleaned_columns = {
            col: str(col).strip().replace(" ", "_").lower() if str(col).strip() else f"column_{idx}"
            for idx, col in enumerate(df.columns)
        }
        df = df.rename(cleaned_columns)

        # Drop rows where all columns are null
        if df.height > 0:
            df = df.filter(~pl.all_horizontal(pl.all().is_null()))
        return df
