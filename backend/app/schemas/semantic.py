from pydantic import BaseModel, Field
from typing import Literal

SemanticColumnType = Literal["metric", "dimension", "identifier", "date", "text", "unknown"]
AggregationType = Literal["sum", "avg", "count", "max", "min", "none"]


class SemanticColumn(BaseModel):
    """
    Business meaning and query semantic rules for a dataset column.
    Generated automatically by heuristics or LLM Copilot and editable/verifiable by the user.
    """

    name: str = Field(..., description="Original physical column name in database")
    label: str = Field(..., description="Human-friendly display name (e.g., 'Total Revenue')")
    description: str = Field(default="", description="Business definition and meaning of the column")
    column_type: SemanticColumnType = Field(default="dimension", description="Semantic role in analytics")
    aggregation: AggregationType = Field(default="none", description="Default aggregation function for metrics")
    aliases: list[str] = Field(default_factory=list, description="Synonyms, alternative names, or search terms for Text-to-SQL")
    is_verified: bool = Field(default=False, description="True if confirmed or edited by user")


class SemanticLayer(BaseModel):
    """Full semantic business layer for a dataset."""

    dataset_id: str = Field(..., description="Unique dataset UUID")
    columns: list[SemanticColumn] = Field(default_factory=list, description="List of column semantic definitions")
    sample_questions: list[str] = Field(default_factory=list, description="Recommended golden questions for analytics")


class UpdateSemanticLayerRequest(BaseModel):
    """Request payload to update column semantic definitions."""

    columns: list[SemanticColumn] = Field(..., description="Updated list of semantic column definitions")
    sample_questions: list[str] = Field(default_factory=list, description="Updated list of sample questions")
