from abc import ABC, abstractmethod
from openai import AsyncOpenAI
from app.config import settings


class EmbeddingProvider(ABC):
    """
    Abstract interface for embedding text into vectors.
    Allows swapping OpenAI with local models (e.g. Ollama, FastEmbed)
    without modifying retrieval or agent code.
    """

    @abstractmethod
    async def embed(self, text: str) -> list[float]:
        """Embed a single string into a float vector."""
        pass

    @abstractmethod
    async def embed_batch(self, texts: list[str]) -> list[list[float]]:
        """Embed multiple strings at once in a single request."""
        pass


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """
    OpenAI embedding provider using text-embedding-3-small
    (1536 dimensions, highly cost-effective and accurate).
    """

    def __init__(self):
        self._client = None
        self.model = settings.EMBEDDING_MODEL

    @property
    def client(self) -> AsyncOpenAI:
        if self._client is None:
            self._client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        return self._client

    async def embed(self, text: str) -> list[float]:
        response = await self.client.embeddings.create(
            input=[text],
            model=self.model,
        )
        return response.data[0].embedding

    async def embed_batch(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        response = await self.client.embeddings.create(
            input=texts,
            model=self.model,
        )
        return [item.embedding for item in response.data]


# Global shared instance
embedding_provider = OpenAIEmbeddingProvider()
