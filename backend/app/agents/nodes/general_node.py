import re
import json
import logging
from sqlalchemy import select
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
from app.core.database import AsyncSessionLocal
from app.models.dataset import Dataset
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)

# Fast regex patterns for obvious conversational / greeting / chitchat queries
GENERAL_GREETINGS_PATTERN = re.compile(
    r"^(hi+|hello+|hey+|howdy|hola|greetings|good\s+(morning|afternoon|evening|day)|"
    r"how\s+are\s+you(\s+doing)?|what('s|\s+is)\s+up|sup|"
    r"who\s+are\s+you|what\s+can\s+you\s+do|what\s+are\s+you|"
    r"help(\s+me)?|can\s+you\s+help\s+me|"
    r"tell\s+me\s+a\s+joke|thank(s|\s+you)|bye|goodbye)[\s!?.]*$",
    re.IGNORECASE,
)

ROUTER_PROMPT = """You are an intent classifier for a data analytics platform.
The user is in a workspace with an uploaded dataset.
Classify whether the user's input is:
1. "general": Greetings, pleasantries, chit-chat, assistant identity/capabilities, general conversational questions NOT asking to analyze or query the loaded dataset. (e.g. "hii how are you", "who are you", "what can you do", "thanks", "tell me a joke")
2. "dataset": An analytical question or instruction to query, inspect, summarize, filter, aggregate, compare, or visualize data from the dataset. (e.g. "how many customers", "show sales by month", "top 5 items", "what is this data about", "explain trends")

Respond ONLY with a JSON object:
{"intent": "general" | "dataset"}
"""

GENERAL_CHAT_PROMPT = """You are AskIt AI, a friendly, intelligent, and world-class AI data analytics assistant.
The user is chatting with you or asking a general question (e.g., greetings, how are you, who you are, what you can do).

Respond warmly, conversationally, and concisely (2 to 4 sentences).
- If the user greeted you (e.g. "hii how are you"), greet them back warmly and state that you're ready to help them explore their data.
- Mention that they can ask questions about metrics, rankings, trends, distributions, or generate charts.
- Mention the active dataset name if provided in context and suggest 2 quick sample questions they could ask.
"""


async def router_node(state: dict) -> dict:
    """
    Evaluates whether the user's query is a general query (greetings, chit-chat)
    or a dataset analytical query.
    """
    question = (state.get("question") or "").strip()

    # Fast pattern match for common greetings and pleasantries
    if GENERAL_GREETINGS_PATTERN.match(question):
        logger.info(f"Router fast-matched general query: '{question}'")
        return {
            **state,
            "intent": "general",
        }

    # If question is short (<= 3 words) and does not look like SQL/data words
    words = question.lower().split()
    if len(words) <= 3 and any(w in ["hi", "hii", "hello", "hey", "sup", "thanks"] for w in words):
        return {
            **state,
            "intent": "general",
        }

    # For ambiguous inputs, use fast LLM classification
    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=0.0,
            api_key=settings.OPENAI_API_KEY,
            model_kwargs={"response_format": {"type": "json_object"}},
        )

        messages = [
            SystemMessage(content=ROUTER_PROMPT),
            HumanMessage(content=f"User input: \"{question}\""),
        ]

        response = await llm.ainvoke(messages)
        res_json = json.loads(str(response.content).strip())
        intent = res_json.get("intent", "dataset")
        logger.info(f"Router LLM classified '{question}' as: {intent}")
        return {
            **state,
            "intent": intent,
        }
    except Exception as e:
        logger.warning(f"Router LLM fallback to dataset: {e}")
        return {
            **state,
            "intent": "dataset",
        }


async def general_query_node(state: dict) -> dict:
    """
    Handles general conversational queries (greetings, identity, capabilities)
    without running SQL or triggering errors.
    """
    job_id = state.get("job_id")
    dataset_id = state.get("dataset_id")
    question = state.get("question", "")

    await emit_progress(job_id, "general", "Responding to your question...")

    # Look up dataset name if available
    dataset_name = ""
    if dataset_id:
        try:
            async with AsyncSessionLocal() as db:
                res = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
                ds = res.scalar_one_or_none()
                if ds:
                    dataset_name = ds.name
        except Exception as e:
            logger.warning(f"Could not fetch dataset name in general_node: {e}")

    dataset_context = f"Active Dataset: '{dataset_name}'" if dataset_name else "No dataset selected."

    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=0.7,
            api_key=settings.OPENAI_API_KEY,
        )

        user_content = f"""Context: {dataset_context}
User Input: "{question}"
"""

        messages = [
            SystemMessage(content=GENERAL_CHAT_PROMPT),
            HumanMessage(content=user_content),
        ]

        response = await llm.ainvoke(messages)
        reply = str(response.content).strip()

        logger.info(f"General query reply for '{question}': {reply}")

        return {
            **state,
            "analysis_summary": reply,
            "sql_valid": False,
            "generated_sql": None,
            "result_rows": [],
            "column_names": [],
            "row_count": 0,
            "error": None,  # Explicitly clear error so it's a successful response
        }
    except Exception as e:
        logger.error(f"Failed in general_query_node: {e}")
        fallback_reply = (
            f"Hello! I'm AskIt, your AI data analytics assistant"
            + (f" for **{dataset_name}**" if dataset_name else "")
            + ". How can I help you explore or analyze your data today?"
        )
        return {
            **state,
            "analysis_summary": fallback_reply,
            "sql_valid": False,
            "generated_sql": None,
            "result_rows": [],
            "column_names": [],
            "row_count": 0,
            "error": None,
        }
