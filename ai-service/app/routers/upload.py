"""API routes for file uploads and PDF processing."""
import os
import uuid
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File

from ..config import settings
from ..services.pdf_service import PDFService
from ..models.schemas import PDFExtractResponse

router = APIRouter(prefix="/upload", tags=["upload"])

pdf_service = PDFService()


@router.post("/pdf", response_model=PDFExtractResponse)
async def upload_and_extract_pdf(file: UploadFile = File(...)):
    """
    Upload a PDF file and extract its text content.
    
    The extracted text can be used as reference material
    for generating book outlines and chapters.
    
    Args:
        file: PDF file to upload
        
    Returns:
        Extracted text content organized by page
    """
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )
    
    # Check file size
    file.file.seek(0, 2)  # Seek to end
    size = file.file.tell()
    file.file.seek(0)  # Reset
    
    if size > settings.max_file_size:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum size is {settings.max_file_size // 1024 // 1024}MB"
        )
    
    # Save uploaded file
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_id = str(uuid.uuid4())
    filepath = upload_dir / f"{file_id}.pdf"
    
    try:
        with open(filepath, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Extract text
        result = pdf_service.extract_text(str(filepath))
        
        return result
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Clean up uploaded file
        if filepath.exists():
            os.remove(filepath)


@router.post("/pdf/chunks")
async def upload_and_chunk_pdf(file: UploadFile = File(...)):
    """
    Upload a PDF and return semantically chunked text.
    
    Chunks are optimized for AI processing, maintaining
    semantic coherence while fitting context windows.
    
    Returns a list of text chunks suitable for reference
    in outline/chapter generation.
    """
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )
    
    # Save uploaded file
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_id = str(uuid.uuid4())
    filepath = upload_dir / f"{file_id}.pdf"
    
    try:
        with open(filepath, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Extract and chunk
        chunks = pdf_service.extract_with_chunking(str(filepath))
        
        return {
            "filename": file.filename,
            "num_chunks": len(chunks),
            "chunks": chunks
        }
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Clean up uploaded file
        if filepath.exists():
            os.remove(filepath)
