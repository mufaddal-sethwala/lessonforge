"""API routes for AI content generation."""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import Optional

from ..providers import get_provider
from ..models.schemas import (
    OutlineRequest, OutlineResponse,
    ChapterRequest, ChapterResponse,
    QuizRequest, QuizResponse,
    ImageRequest, ImageResponse,
    JobResponse, JobStatus
)
from ..services.job_service import get_job_service

router = APIRouter(prefix="/generate", tags=["generation"])


@router.post("/outline", response_model=OutlineResponse)
async def generate_outline(request: OutlineRequest):
    """
    Generate a book outline from a topic.
    
    Uses the configured AI provider to create a structured
    outline with chapters, descriptions, and key concepts.
    """
    provider = get_provider()
    try:
        result = await provider.generate_outline(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chapter", response_model=ChapterResponse)
async def generate_chapter(request: ChapterRequest):
    """
    Generate content for a single chapter.
    
    Creates comprehensive chapter content including sections,
    examples, and suggested image placements.
    """
    provider = get_provider()
    try:
        result = await provider.generate_chapter(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/quiz", response_model=QuizResponse)
async def generate_quiz(request: QuizRequest):
    """
    Generate a quiz for a chapter.
    
    Creates multiple choice and true/false questions
    based on chapter content.
    """
    provider = get_provider()
    try:
        result = await provider.generate_quiz(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/image", response_model=ImageResponse)
async def generate_image(request: ImageRequest):
    """
    Generate an educational image.
    
    Creates images for chapter illustrations, diagrams,
    and visual aids.
    """
    provider = get_provider()
    try:
        result = await provider.generate_image(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/job/{job_id}", response_model=JobResponse)
async def get_job_status(job_id: str):
    """
    Get the status of a background generation job.
    
    Returns current progress and results when complete.
    """
    job_service = get_job_service()
    return job_service.get_status(job_id)


@router.delete("/job/{job_id}")
async def cancel_job(job_id: str):
    """Cancel a pending or running job."""
    job_service = get_job_service()
    if job_service.cancel(job_id):
        return {"message": "Job cancelled"}
    raise HTTPException(status_code=404, detail="Job not found or already completed")
