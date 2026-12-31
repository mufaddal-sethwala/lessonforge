"""
LessonForge AI Service

FastAPI-based AI service for educational content generation.
Provides endpoints for:
- Book outline generation
- Chapter content creation
- Quiz generation
- Image generation (cover and illustrations)
- PDF text extraction
- Export to PDF and slides
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import generation_router, export_router, upload_router
from .providers import get_provider

app = FastAPI(
    title="LessonForge AI Service",
    description="AI-powered educational content generation service",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(generation_router)
app.include_router(export_router)
app.include_router(upload_router)


@app.get("/")
async def root():
    """Service information endpoint."""
    provider = get_provider()
    return {
        "service": "LessonForge AI Service",
        "version": "1.0.0",
        "provider": provider.name,
        "status": "healthy"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint for container orchestration."""
    return {
        "status": "healthy",
        "provider": get_provider().name
    }


@app.get("/provider")
async def get_provider_info():
    """Get information about the configured AI provider."""
    provider = get_provider()
    return {
        "name": provider.name,
        "description": f"Using {provider.name} provider for AI generation",
        "features": [
            "outline_generation",
            "chapter_generation",
            "quiz_generation",
            "image_generation",
            "pdf_extraction",
            "export"
        ]
    }
