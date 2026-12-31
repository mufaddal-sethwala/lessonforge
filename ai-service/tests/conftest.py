"""Pytest configuration and fixtures."""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.providers import reset_provider


@pytest.fixture(autouse=True)
def reset_provider_before_test():
    """Reset the provider singleton before each test."""
    reset_provider()
    yield
    reset_provider()


@pytest.fixture
def client():
    """Create a test client for the FastAPI app."""
    return TestClient(app)


@pytest.fixture
def sample_outline_request():
    """Sample outline request for testing."""
    return {
        "topic": "Introduction to Python Programming",
        "target_audience": "Beginners",
        "num_chapters": 3
    }


@pytest.fixture
def sample_chapter_request():
    """Sample chapter request for testing."""
    return {
        "book_title": "Learn Python",
        "chapter_number": 1,
        "chapter_title": "Getting Started with Python",
        "chapter_description": "An introduction to Python basics"
    }


@pytest.fixture
def sample_quiz_request():
    """Sample quiz request for testing."""
    return {
        "chapter_title": "Variables and Data Types",
        "num_questions": 3,
        "difficulty": "easy"
    }


@pytest.fixture
def sample_image_request():
    """Sample image request for testing."""
    return {
        "description": "A diagram showing Python data types",
        "style": "educational",
        "width": 400,
        "height": 300
    }
