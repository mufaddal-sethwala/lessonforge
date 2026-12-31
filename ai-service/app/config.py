"""Configuration settings for the AI service."""
from pydantic_settings import BaseSettings
from typing import Literal


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # AI Provider Configuration
    ai_provider: Literal["mock", "openai"] = "mock"
    openai_api_key: str = ""
    openai_model: str = "gpt-4"
    
    # Redis Configuration
    redis_url: str = "redis://localhost:6379"
    
    # File Storage
    upload_dir: str = "/app/uploads"
    export_dir: str = "/app/exports"
    max_file_size: int = 10485760  # 10MB
    
    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
