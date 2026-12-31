"""PDF extraction service using PyMuPDF."""
import fitz  # PyMuPDF
from typing import List
from pathlib import Path

from ..models.schemas import PDFChunk, PDFExtractResponse


class PDFService:
    """
    Service for extracting and processing PDF documents.
    
    Uses PyMuPDF (fitz) for reliable PDF text extraction with
    support for various PDF formats and encodings.
    """
    
    def __init__(self, chunk_size: int = 1000):
        """
        Initialize PDF service.
        
        Args:
            chunk_size: Target word count per chunk for processing
        """
        self.chunk_size = chunk_size
    
    def extract_text(self, file_path: str) -> PDFExtractResponse:
        """
        Extract text from a PDF file.
        
        Args:
            file_path: Path to the PDF file
            
        Returns:
            PDFExtractResponse with extracted chunks
            
        Raises:
            FileNotFoundError: If file doesn't exist
            ValueError: If file is not a valid PDF
        """
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"PDF file not found: {file_path}")
        
        try:
            doc = fitz.open(file_path)
        except Exception as e:
            raise ValueError(f"Could not open PDF: {e}")
        
        chunks: List[PDFChunk] = []
        total_word_count = 0
        
        for page_num in range(len(doc)):
            page = doc[page_num]
            text = page.get_text()
            
            if text.strip():
                word_count = len(text.split())
                total_word_count += word_count
                
                chunks.append(PDFChunk(
                    page_number=page_num + 1,
                    content=text.strip(),
                    word_count=word_count
                ))
        
        doc.close()
        
        return PDFExtractResponse(
            filename=path.name,
            total_pages=len(doc),
            chunks=chunks,
            total_word_count=total_word_count
        )
    
    def extract_with_chunking(self, file_path: str) -> List[str]:
        """
        Extract PDF text and split into semantic chunks.
        
        Chunks are optimized for LLM context windows while
        maintaining semantic coherence.
        
        Args:
            file_path: Path to the PDF file
            
        Returns:
            List of text chunks suitable for AI processing
        """
        response = self.extract_text(file_path)
        
        all_text = "\n\n".join(chunk.content for chunk in response.chunks)
        
        # Split into paragraphs first
        paragraphs = [p.strip() for p in all_text.split("\n\n") if p.strip()]
        
        # Combine paragraphs into chunks of target size
        chunks = []
        current_chunk = []
        current_word_count = 0
        
        for para in paragraphs:
            para_words = len(para.split())
            
            if current_word_count + para_words > self.chunk_size and current_chunk:
                chunks.append("\n\n".join(current_chunk))
                current_chunk = [para]
                current_word_count = para_words
            else:
                current_chunk.append(para)
                current_word_count += para_words
        
        if current_chunk:
            chunks.append("\n\n".join(current_chunk))
        
        return chunks
