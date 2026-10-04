import polars as pl
from app.schemas.profile import DataProfile, ColumnProfile


class DataProfiler:
    """
    Analyzes a Polars DataFrame and produces a structured DataProfile.
    Pure computation — decoupled from databases, storage, and HTTP.
    """

    def profile(self, dataset_id: str, df: pl.DataFrame) -> DataProfile:
        row_count = df.height
        column_count = df.width
        duplicate_rows = (row_count - df.unique().height) if row_count > 0 else 0

        columns = [self._profile_column(df, col) for col in df.columns]
        warnings = self._generate_warnings(columns, duplicate_rows, row_count)

        return DataProfile(
            dataset_id=dataset_id,
            row_count=row_count,
            column_count=column_count,
            duplicate_rows=duplicate_rows,
            columns=columns,
            warnings=warnings,
        )

    def _profile_column(self, df: pl.DataFrame, col: str) -> ColumnProfile:
        series = df[col]
        null_count = int(series.null_count())
        null_pct = round((null_count / df.height) * 100, 2) if df.height > 0 else 0.0
        unique_count = int(series.n_unique())

        min_val, max_val = None, None
        non_null = series.drop_nulls()

        if len(non_null) > 0:
            if series.dtype in (
                pl.Int8, pl.Int16, pl.Int32, pl.Int64,
                pl.UInt8, pl.UInt16, pl.UInt32, pl.UInt64,
                pl.Float32, pl.Float64, pl.Decimal,
            ):
                min_val = str(non_null.min())
                max_val = str(non_null.max())
            elif series.dtype in (pl.Date, pl.Datetime):
                min_val = str(non_null.min())
                max_val = str(non_null.max())

        # Top 5 most common values
        top_values: list[str] = []
        if len(non_null) > 0:
            try:
                top_df = (
                    non_null
                    .value_counts()
                    .sort("count", descending=True)
                    .head(5)
                )
                top_values = [str(val) for val in top_df[col].to_list()]
            except Exception:
                top_values = [str(v) for v in non_null.head(5).to_list()]

        return ColumnProfile(
            name=col,
            dtype=self._normalize_dtype(series.dtype),
            null_count=null_count,
            null_pct=null_pct,
            unique_count=unique_count,
            min_value=min_val,
            max_value=max_val,
            top_values=top_values,
            is_likely_id=self._is_id(col, series),
            is_likely_date=self._is_date(col, series),
            is_likely_numeric_metric=self._is_metric(col, series),
        )

    def _normalize_dtype(self, dtype: pl.DataType) -> str:
        if dtype in (
            pl.Int8, pl.Int16, pl.Int32, pl.Int64,
            pl.UInt8, pl.UInt16, pl.UInt32, pl.UInt64,
        ):
            return "integer"
        if dtype in (pl.Float32, pl.Float64, pl.Decimal):
            return "float"
        if dtype in (pl.Date, pl.Datetime, pl.Duration, pl.Time):
            return "date"
        if dtype == pl.Boolean:
            return "boolean"
        return "string"

    def _is_id(self, col: str, series: pl.Series) -> bool:
        """Heuristic: column is an ID if name contains 'id'/'key'/'code' and uniqueness > 90%."""
        col_lower = col.lower()
        name_hint = (
            "id" in col_lower
            or col_lower.endswith("_id")
            or col_lower.startswith("id_")
            or col_lower.endswith("_key")
            or "code" in col_lower
            or "uuid" in col_lower
        )
        non_null_len = len(series.drop_nulls())
        if non_null_len == 0:
            return False
        uniqueness = series.drop_nulls().n_unique() / non_null_len
        return bool(name_hint and uniqueness > 0.85)

    def _is_date(self, col: str, series: pl.Series) -> bool:
        if series.dtype in (pl.Date, pl.Datetime, pl.Time):
            return True
        col_lower = col.lower()
        date_hints = ["date", "time", "timestamp", "year", "month", "day", "_at", "period"]
        return any(hint in col_lower for hint in date_hints)

    def _is_metric(self, col: str, series: pl.Series) -> bool:
        """Heuristic: quantifiable numeric metric."""
        metric_words = [
            "amount", "revenue", "sales", "count", "total", "price",
            "cost", "qty", "quantity", "profit", "discount", "margin",
            "score", "rate", "sum", "balance", "volume",
        ]
        col_lower = col.lower()
        name_hint = any(w in col_lower for w in metric_words)
        is_numeric = series.dtype in (
            pl.Int8, pl.Int16, pl.Int32, pl.Int64,
            pl.UInt8, pl.UInt16, pl.UInt32, pl.UInt64,
            pl.Float32, pl.Float64, pl.Decimal,
        )
        return bool(is_numeric and name_hint)

    def _generate_warnings(
        self, columns: list[ColumnProfile], duplicate_rows: int, row_count: int
    ) -> list[str]:
        warnings = []
        for col in columns:
            if col.null_pct >= 20.0:
                warnings.append(f"Column '{col.name}' has {col.null_pct}% missing values.")
            if col.unique_count == 1 and row_count > 1:
                warnings.append(f"Column '{col.name}' contains a single constant value across all rows.")

        if duplicate_rows > 0 and row_count > 0:
            pct = round((duplicate_rows / row_count) * 100, 1)
            warnings.append(f"{duplicate_rows} duplicate rows detected ({pct}% of dataset).")

        return warnings
