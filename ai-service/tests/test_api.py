"""Tests for API endpoints."""
import pytest
from fastapi.testclient import TestClient


class TestHealthEndpoints:
    """Test health and info endpoints."""
    
    def test_root_endpoint(self, client):
        """Test root endpoint returns service info."""
        response = client.get("/")
        assert response.status_code == 200
        
        data = response.json()
        assert data["service"] == "LessonForge AI Service"
        assert data["status"] == "healthy"
    
    def test_health_endpoint(self, client):
        """Test health check endpoint."""
        response = client.get("/health")
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "healthy"
    
    def test_provider_endpoint(self, client):
        """Test provider info endpoint."""
        response = client.get("/provider")
        assert response.status_code == 200
        
        data = response.json()
        assert "name" in data
        assert "features" in data


class TestGenerationEndpoints:
    """Test AI generation endpoints."""
    
    def test_generate_outline(self, client, sample_outline_request):
        """Test outline generation endpoint."""
        response = client.post("/generate/outline", json=sample_outline_request)
        assert response.status_code == 200
        
        data = response.json()
        assert "title" in data
        assert "chapters" in data
        assert len(data["chapters"]) == 3
    
    def test_generate_chapter(self, client, sample_chapter_request):
        """Test chapter generation endpoint."""
        response = client.post("/generate/chapter", json=sample_chapter_request)
        assert response.status_code == 200
        
        data = response.json()
        assert "content" in data
        assert "word_count" in data
        assert data["word_count"] > 0
    
    def test_generate_quiz(self, client, sample_quiz_request):
        """Test quiz generation endpoint."""
        response = client.post("/generate/quiz", json=sample_quiz_request)
        assert response.status_code == 200
        
        data = response.json()
        assert "questions" in data
        assert len(data["questions"]) == 3
    
    def test_generate_image(self, client, sample_image_request):
        """Test image generation endpoint."""
        response = client.post("/generate/image", json=sample_image_request)
        assert response.status_code == 200
        
        data = response.json()
        assert "image_base64" in data
        assert data["mime_type"] == "image/png"


class TestExportEndpoints:
    """Test export endpoints."""
    
    def test_export_pdf(self, client):
        """Test PDF export endpoint."""
        book = {
            "title": "Test Book",
            "description": "A test book",
            "author": "Test Author"
        }
        chapters = [
            {
                "title": "Chapter 1",
                "content": "# Chapter 1\n\nThis is test content."
            }
        ]
        
        response = client.post(
            "/export/pdf",
            json={"book": book, "chapters": chapters}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "file_path" in data
    
    def test_export_slides(self, client):
        """Test slides export endpoint."""
        book = {
            "title": "Test Presentation",
            "description": "A test presentation"
        }
        chapters = [
            {
                "title": "Introduction",
                "key_takeaways": ["Point 1", "Point 2"]
            }
        ]
        
        response = client.post(
            "/export/slides",
            json={"book": book, "chapters": chapters}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "file_path" in data


class TestValidation:
    """Test input validation."""
    
    def test_outline_validation(self, client):
        """Test that outline requires topic."""
        response = client.post("/generate/outline", json={})
        assert response.status_code == 422
    
    def test_chapter_validation(self, client):
        """Test that chapter requires required fields."""
        response = client.post("/generate/chapter", json={"book_title": "Test"})
        assert response.status_code == 422
    
    def test_quiz_num_questions_range(self, client):
        """Test quiz question count validation."""
        response = client.post(
            "/generate/quiz",
            json={"chapter_title": "Test", "num_questions": 100}
        )
        assert response.status_code == 422
