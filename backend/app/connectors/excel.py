import io
import polars as pl
from app.connectors.base import DataSourceConnector


class ExcelConnector(DataSourceConnector):
    """
    Reads Excel files (.xlsx, .xls) and returns a normalized Polars DataFrame.
    """

    def supported_extensions(self) -> list[str]:
        return ["xlsx", "xls"]

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        try:
            # Calamine supports both modern .xlsx and legacy .xls binary format
            df = pl.read_excel(io.BytesIO(file_bytes), engine="calamine")
        except Exception:
            try:
                df = pl.read_excel(io.BytesIO(file_bytes), engine="openpyxl")
            except Exception:
                df = pl.read_excel(io.BytesIO(file_bytes))
        return self._clean(df)

    def _clean(self, df: pl.DataFrame) -> pl.DataFrame:
        """Strip whitespace from column names, snake_case them, and remove fully empty rows."""
        # Sanitize column names: strip spaces, replace whitespace with underscores, lowercase
        cleaned_columns = {
            col: str(col).strip().replace(" ", "_").lower() if str(col).strip() else f"column_{idx}"
            for idx, col in enumerate(df.columns)
        }
        df = df.rename(cleaned_columns)

        # Drop rows where all columns are null
        if df.height > 0:
            df = df.filter(~pl.all_horizontal(pl.all().is_null()))
        return df
