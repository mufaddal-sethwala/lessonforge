"""Tests for AI providers."""
import pytest
from app.providers import MockProvider, get_provider
from app.models.schemas import (
    OutlineRequest, ChapterRequest, QuizRequest, ImageRequest
)


class TestMockProvider:
    """Test suite for the MockProvider."""
    
    @pytest.fixture
    def provider(self):
        return MockProvider()
    
    @pytest.mark.asyncio
    async def test_provider_name(self, provider):
        """Test that provider returns correct name."""
        assert provider.name == "mock"
    
    @pytest.mark.asyncio
    async def test_generate_outline(self, provider):
        """Test outline generation."""
        request = OutlineRequest(
            topic="Machine Learning Basics",
            num_chapters=3
        )
        
        result = await provider.generate_outline(request)
        
        assert result.title is not None
        assert "Machine Learning" in result.title
        assert len(result.chapters) == 3
        assert result.chapters[0].chapter_number == 1
        assert result.estimated_total_pages > 0
    
    @pytest.mark.asyncio
    async def test_generate_chapter(self, provider):
        """Test chapter content generation."""
        request = ChapterRequest(
            book_title="Test Book",
            chapter_number=1,
            chapter_title="Introduction",
            chapter_description="Getting started"
        )
        
        result = await provider.generate_chapter(request)
        
        assert result.content is not None
        assert result.word_count > 0
        assert len(result.image_suggestions) > 0
        assert len(result.key_takeaways) > 0
    
    @pytest.mark.asyncio
    async def test_generate_quiz(self, provider):
        """Test quiz generation."""
        request = QuizRequest(
            chapter_title="Test Chapter",
            num_questions=5
        )
        
        result = await provider.generate_quiz(request)
        
        assert result.chapter_title == "Test Chapter"
        assert len(result.questions) == 5
        assert all(q.points > 0 for q in result.questions)
        assert result.total_points == sum(q.points for q in result.questions)
    
    @pytest.mark.asyncio
    async def test_generate_image(self, provider):
        """Test image generation."""
        request = ImageRequest(
            description="A test diagram",
            width=400,
            height=300
        )
        
        result = await provider.generate_image(request)
        
        assert result.image_base64 is not None
        assert result.mime_type == "image/png"
        assert result.width == 400
        assert result.height == 300


class TestProviderFactory:
    """Test the provider factory."""
    
    def test_get_mock_provider(self, monkeypatch):
        """Test getting mock provider."""
        monkeypatch.setenv("AI_PROVIDER", "mock")
        
        from app.providers import reset_provider
        reset_provider()
        
        provider = get_provider()
        assert provider.name == "mock"
    
    def test_provider_singleton(self):
        """Test that provider is a singleton."""
        provider1 = get_provider()
        provider2 = get_provider()
        assert provider1 is provider2
