"""Base AI Provider interface defining the contract for all providers."""
from abc import ABC, abstractmethod
from typing import List, Optional
from ..models.schemas import (
    OutlineRequest,
    OutlineResponse,
    ChapterRequest,
    ChapterResponse,
    QuizRequest,
    QuizResponse,
    ImageRequest,
    ImageResponse,
)


class AIProvider(ABC):
    """
    Abstract base class defining the AI provider interface.
    
    This abstraction allows swapping between different AI backends
    (mock for testing/demo, OpenAI for production) without changing
    the application logic. Follows the Strategy pattern.
    """
    
    @property
    @abstractmethod
    def name(self) -> str:
        """Return the provider name for logging and debugging."""
        pass
    
    @abstractmethod
    async def generate_outline(self, request: OutlineRequest) -> OutlineResponse:
        """
        Generate a book outline from a topic or reference content.
        
        Args:
            request: Contains topic, optional reference_text, and preferences
            
        Returns:
            OutlineResponse with title, description, and chapter outlines
        """
        pass
    
    @abstractmethod
    async def generate_chapter(self, request: ChapterRequest) -> ChapterResponse:
        """
        Generate chapter content based on outline and context.
        
        Args:
            request: Contains chapter title, outline, book context, and style preferences
            
        Returns:
            ChapterResponse with formatted content and suggested images
        """
        pass
    
    @abstractmethod
    async def generate_quiz(self, request: QuizRequest) -> QuizResponse:
        """
        Generate quiz questions from chapter content.
        
        Args:
            request: Contains chapter content and quiz parameters
            
        Returns:
            QuizResponse with questions, options, and correct answers
        """
        pass
    
    @abstractmethod
    async def generate_image(self, request: ImageRequest) -> ImageResponse:
        """
        Generate an image based on description.
        
        Args:
            request: Contains image description and style preferences
            
        Returns:
            ImageResponse with base64 encoded image data
        """
        pass
