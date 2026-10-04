from app.connectors.base import DataSourceConnector
from app.connectors.excel import ExcelConnector
from app.connectors.csv_connector import CSVConnector
from app.connectors.postgresql import PostgreSQLConnector
from app.connectors.mysql import MySQLConnector


# Registry: file extension → connector class
_REGISTRY: dict[str, type[DataSourceConnector]] = {}


def _register(connector_class: type[DataSourceConnector]):
    """Register a connector for all its supported file extensions."""
    instance = connector_class()
    for ext in instance.supported_extensions():
        _REGISTRY[ext] = connector_class


# Register all built-in connectors
_register(ExcelConnector)
_register(CSVConnector)


def get_connector(file_type: str) -> DataSourceConnector:
    """
    Get the right connector for a file type.
    Adding a new file type = add a new class + register it here.
    No other code changes needed (Open/Closed Principle).
    """
    cls = _REGISTRY.get(file_type.lower())
    if not cls:
        raise ValueError(f"No connector found for file type: {file_type}")
    return cls()
