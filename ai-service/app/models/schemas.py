"""Pydantic schemas for API requests and responses."""
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from enum import Enum


# =============================================================================
# Outline Generation
# =============================================================================

class OutlineRequest(BaseModel):
    """Request to generate a book outline."""
    topic: str = Field(..., description="Main topic for the book")
    target_audience: Optional[str] = Field(None, description="Intended audience")
    num_chapters: Optional[int] = Field(5, ge=1, le=20, description="Number of chapters")
    reference_text: Optional[str] = Field(None, description="Optional reference content")
    
    class Config:
        json_schema_extra = {
            "example": {
                "topic": "Introduction to Machine Learning",
                "target_audience": "College students",
                "num_chapters": 6
            }
        }


class ChapterOutline(BaseModel):
    """Outline for a single chapter."""
    chapter_number: int
    title: str
    description: str
    estimated_pages: int = 5
    key_concepts: List[str] = []


class OutlineResponse(BaseModel):
    """Generated book outline."""
    title: str
    description: str
    target_audience: str
    chapters: List[ChapterOutline]
    estimated_total_pages: int


# =============================================================================
# Chapter Generation
# =============================================================================

class ChapterRequest(BaseModel):
    """Request to generate chapter content."""
    book_title: str
    chapter_number: int
    chapter_title: str
    chapter_description: str
    chapter_outline: Optional[str] = None
    previous_chapter_summary: Optional[str] = None
    style: Optional[str] = Field("educational", description="Writing style")
    
    class Config:
        json_schema_extra = {
            "example": {
                "book_title": "Introduction to Machine Learning",
                "chapter_number": 1,
                "chapter_title": "What is Machine Learning?",
                "chapter_description": "An introduction to ML concepts"
            }
        }


class ImageSuggestion(BaseModel):
    """Suggested image for chapter content."""
    description: str
    placement: str
    style: str


class ChapterResponse(BaseModel):
    """Generated chapter content."""
    content: str
    word_count: int
    image_suggestions: List[ImageSuggestion]
    key_takeaways: List[str]


# =============================================================================
# Quiz Generation
# =============================================================================

class QuizRequest(BaseModel):
    """Request to generate a quiz."""
    chapter_title: str
    chapter_content: Optional[str] = None
    num_questions: Optional[int] = Field(5, ge=1, le=20)
    difficulty: Optional[Literal["easy", "medium", "hard"]] = "medium"
    time_limit: Optional[int] = Field(None, description="Time limit in minutes")
    
    class Config:
        json_schema_extra = {
            "example": {
                "chapter_title": "Introduction to Variables",
                "num_questions": 5,
                "difficulty": "medium"
            }
        }


class QuizQuestion(BaseModel):
    """A single quiz question."""
    question_number: int
    question_text: str
    question_type: Literal["multiple_choice", "true_false"]
    options: List[str]
    correct_answer: int = Field(..., description="Index of correct option")
    explanation: str
    points: int = 10


class QuizResponse(BaseModel):
    """Generated quiz."""
    chapter_title: str
    questions: List[QuizQuestion]
    total_points: int
    time_limit_minutes: int


# =============================================================================
# Image Generation
# =============================================================================

class ImageRequest(BaseModel):
    """Request to generate an image."""
    description: str = Field(..., description="Description of the image to generate")
    style: Optional[str] = Field("educational", description="Art style")
    width: Optional[int] = Field(800, ge=256, le=2048)
    height: Optional[int] = Field(600, ge=256, le=2048)
    
    class Config:
        json_schema_extra = {
            "example": {
                "description": "A diagram showing the components of a neural network",
                "style": "clean educational diagram",
                "width": 800,
                "height": 600
            }
        }


class ImageResponse(BaseModel):
    """Generated image response."""
    image_base64: str
    mime_type: str = "image/png"
    width: int
    height: int
    description: str


# =============================================================================
# PDF Processing
# =============================================================================

class PDFExtractRequest(BaseModel):
    """Request to extract text from PDF."""
    file_path: str


class PDFChunk(BaseModel):
    """A chunk of extracted PDF content."""
    page_number: int
    content: str
    word_count: int


class PDFExtractResponse(BaseModel):
    """Extracted PDF content."""
    filename: str
    total_pages: int
    chunks: List[PDFChunk]
    total_word_count: int


# =============================================================================
# Export
# =============================================================================

class ExportFormat(str, Enum):
    PDF = "pdf"
    SLIDES = "slides"
    HTML = "html"


class ExportRequest(BaseModel):
    """Request to export a book."""
    book_id: str
    format: ExportFormat
    include_quizzes: bool = True
    include_images: bool = True


class ExportResponse(BaseModel):
    """Export result."""
    file_path: str
    file_size: int
    format: str
    download_url: str


# =============================================================================
# Job Status
# =============================================================================

class JobStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class JobResponse(BaseModel):
    """Background job status response."""
    job_id: str
    status: JobStatus
    progress: int = Field(0, ge=0, le=100)
    result: Optional[dict] = None
    error: Optional[str] = None
