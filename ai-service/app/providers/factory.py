"""Factory for creating AI provider instances based on configuration."""
from typing import Optional
from .base import AIProvider
from .mock import MockProvider
from .openai_provider import OpenAIProvider
from ..config import settings


_provider_instance: Optional[AIProvider] = None


def get_provider() -> AIProvider:
    """
    Factory function to get the configured AI provider.
    
    Uses singleton pattern to reuse provider instances.
    Provider is selected based on AI_PROVIDER environment variable:
    - "mock" (default): Uses MockProvider for development/testing
    - "openai": Uses OpenAIProvider (requires OPENAI_API_KEY)
    
    Returns:
        AIProvider: Configured provider instance
        
    Raises:
        ValueError: If configured provider is unknown
    """
    global _provider_instance
    
    if _provider_instance is not None:
        return _provider_instance
    
    provider_name = settings.ai_provider.lower()
    
    if provider_name == "mock":
        _provider_instance = MockProvider()
    elif provider_name == "openai":
        _provider_instance = OpenAIProvider()
    else:
        raise ValueError(f"Unknown AI provider: {provider_name}. Use 'mock' or 'openai'.")
    
    return _provider_instance


def reset_provider() -> None:
    """Reset the provider instance. Useful for testing."""
    global _provider_instance
    _provider_instance = None
