import base64
from cryptography.fernet import Fernet
from app.config import settings


def _get_key() -> bytes:
    """Derive a valid 32-byte urlsafe base64 Fernet key from settings.JWT_SECRET."""
    key = settings.JWT_SECRET.encode()[:32].ljust(32, b"0")
    return base64.urlsafe_b64encode(key)


def encrypt(value: str) -> str:
    """Encrypt a string value for secure storage."""
    if not value:
        return ""
    f = Fernet(_get_key())
    return f.encrypt(value.encode()).decode()


def decrypt(value: str) -> str:
    """Decrypt a stored encrypted string."""
    if not value:
        return ""
    f = Fernet(_get_key())
    return f.decrypt(value.encode()).decode()
