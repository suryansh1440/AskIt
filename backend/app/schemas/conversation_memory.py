from typing import TypedDict, Optional


class CompactTurn(TypedDict):
    """
    Lightweight, distilled representation of a past conversation turn.
    Guaranteed to contain zero raw data rows and zero chart JSON specs.
    Designed to be serialised into LLM prompts with minimal token cost.
    """

    turn_index: int
    user_question: str
    generated_sql: Optional[str]
    brief_summary: Optional[str]  # 1-2 sentence core finding, max ~200 chars
