from abc import ABC, abstractmethod
import polars as pl


class DataSourceConnector(ABC):
    """
    Abstract base for all data source connectors (SOLID: Open/Closed Principle).
    Any new file type (CSV, Excel, JSON, Parquet) implements this interface.
    The common interchange format is always a Polars DataFrame.
    """

    @abstractmethod
    def read(self, file_bytes: bytes) -> pl.DataFrame:
        """
        Read raw file bytes and return a clean Polars DataFrame.
        """
        pass

    @abstractmethod
    def supported_extensions(self) -> list[str]:
        """Return file extensions handled by this connector (e.g. ['xlsx', 'xls'])."""
        pass
