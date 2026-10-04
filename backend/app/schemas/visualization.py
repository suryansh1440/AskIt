from pydantic import BaseModel, Field
from typing import Literal, Optional, List, Union

ChartType = Literal["bar", "line", "pie", "scatter", "table", "none"]


class ChartSpec(BaseModel):
    """
    Safe, serializable chart specification.
    The AI never outputs raw JavaScript/HTML — the frontend renders this specification.
    """
    type: ChartType = Field(..., description="Chart type: bar, line, pie, scatter, table, or none")
    x: Optional[str] = Field(None, description="Column name for X-axis / category")
    y: Optional[Union[str, List[str]]] = Field(None, description="Column name(s) for Y-axis / values")
    series: Optional[str] = Field(None, description="Optional column name for grouping/color series")
    title: str = Field("", description="Human-readable chart title")
    description: str = Field("", description="One-sentence analytical takeaway/insight from the data")
    x_label: Optional[str] = Field(None, description="Label for X-axis")
    y_label: Optional[str] = Field(None, description="Label for Y-axis")
