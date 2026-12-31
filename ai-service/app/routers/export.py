"""API routes for exporting books to various formats."""
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pathlib import Path
from typing import List, Dict, Any, Optional

from ..services.export_service import ExportService
from ..models.schemas import ExportFormat

router = APIRouter(prefix="/export", tags=["export"])

export_service = ExportService()


@router.post("/pdf")
async def export_to_pdf(
    book: Dict[str, Any],
    chapters: List[Dict[str, Any]],
    quizzes: Optional[List[Dict[str, Any]]] = None,
    include_images: bool = True
):
    """
    Export a book to PDF format.
    
    Creates a professionally formatted PDF document with:
    - Title page
    - Table of contents
    - Formatted chapters with images
    - Quiz sections
    
    Returns the path to the generated file for download.
    """
    try:
        filepath = export_service.export_to_pdf(
            book=book,
            chapters=chapters,
            quizzes=quizzes,
            include_images=include_images
        )
        
        return {
            "success": True,
            "file_path": filepath,
            "download_url": f"/export/download/{Path(filepath).name}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/slides")
async def export_to_slides(
    book: Dict[str, Any],
    chapters: List[Dict[str, Any]]
):
    """
    Export a book to PowerPoint slides.
    
    Creates a presentation suitable for teaching with:
    - Title slide
    - Chapter overview slides
    - Key takeaway slides
    
    Returns the path to the generated file for download.
    """
    try:
        filepath = export_service.export_to_slides(
            book=book,
            chapters=chapters
        )
        
        return {
            "success": True,
            "file_path": filepath,
            "download_url": f"/export/download/{Path(filepath).name}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/download/{filename}")
async def download_export(filename: str):
    """
    Download an exported file.
    
    Streams the file directly for download.
    """
    from ..config import settings
    
    filepath = Path(settings.export_dir) / filename
    
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    # Determine media type
    media_type = "application/octet-stream"
    if filename.endswith('.pdf'):
        media_type = "application/pdf"
    elif filename.endswith('.pptx'):
        media_type = "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    
    return FileResponse(
        path=str(filepath),
        filename=filename,
        media_type=media_type
    )
