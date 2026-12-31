"""OpenAI-based AI Provider for production use."""
import json
from typing import Optional
from openai import AsyncOpenAI

from .base import AIProvider
from ..config import settings
from ..models.schemas import (
    OutlineRequest,
    OutlineResponse,
    ChapterOutline,
    ChapterRequest,
    ChapterResponse,
    ImageSuggestion,
    QuizRequest,
    QuizResponse,
    QuizQuestion,
    ImageRequest,
    ImageResponse,
)


class OpenAIProvider(AIProvider):
    """
    OpenAI-powered provider for high-quality AI content generation.
    
    Requires OPENAI_API_KEY environment variable to be set.
    Uses GPT-4 for text generation and DALL-E for images.
    """
    
    def __init__(self):
        if not settings.openai_api_key:
            raise ValueError("OPENAI_API_KEY is required for OpenAI provider")
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)
        self.model = settings.openai_model
    
    @property
    def name(self) -> str:
        return "openai"
    
    async def generate_outline(self, request: OutlineRequest) -> OutlineResponse:
        """Generate a book outline using GPT-4."""
        num_chapters = request.num_chapters or 5
        
        system_prompt = """You are an expert educational content creator. 
        Generate a detailed book outline in JSON format."""
        
        user_prompt = f"""Create a comprehensive book outline about: {request.topic}

Target audience: {request.target_audience or 'General learners'}
Number of chapters: {num_chapters}

{f'Reference material context: {request.reference_text[:2000]}...' if request.reference_text else ''}

Return a JSON object with this exact structure:
{{
    "title": "Book Title",
    "description": "2-3 sentence book description",
    "chapters": [
        {{
            "chapter_number": 1,
            "title": "Chapter Title",
            "description": "Chapter description",
            "estimated_pages": 5,
            "key_concepts": ["concept1", "concept2", "concept3"]
        }}
    ]
}}"""

        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.7
        )
        
        result = json.loads(response.choices[0].message.content)
        
        chapters = [
            ChapterOutline(
                chapter_number=ch["chapter_number"],
                title=ch["title"],
                description=ch["description"],
                estimated_pages=ch.get("estimated_pages", 5),
                key_concepts=ch.get("key_concepts", [])
            )
            for ch in result["chapters"]
        ]
        
        return OutlineResponse(
            title=result["title"],
            description=result["description"],
            target_audience=request.target_audience or "General learners",
            chapters=chapters,
            estimated_total_pages=sum(ch.estimated_pages for ch in chapters)
        )
    
    async def generate_chapter(self, request: ChapterRequest) -> ChapterResponse:
        """Generate chapter content using GPT-4."""
        system_prompt = """You are an expert educational content writer.
        Write engaging, informative chapter content in Markdown format.
        Include clear headings, examples, and practical applications."""
        
        user_prompt = f"""Write a detailed chapter for an educational book.

Book: {request.book_title}
Chapter Title: {request.chapter_title}
Chapter Description: {request.chapter_description}

{f'Chapter outline/notes: {request.chapter_outline}' if request.chapter_outline else ''}

Write comprehensive content including:
- Introduction
- Core concepts with explanations
- Practical examples
- Summary
- Review questions

Use Markdown formatting with proper headings (## for main sections, ### for subsections)."""

        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.7,
            max_tokens=4000
        )
        
        content = response.choices[0].message.content
        
        image_suggestions = [
            ImageSuggestion(
                description=f"Educational diagram illustrating {request.chapter_title}",
                placement="after_introduction",
                style="clean educational diagram"
            ),
            ImageSuggestion(
                description=f"Visual example of {request.chapter_title} concepts in practice",
                placement="mid_chapter",
                style="informative illustration"
            )
        ]
        
        return ChapterResponse(
            content=content,
            word_count=len(content.split()),
            image_suggestions=image_suggestions,
            key_takeaways=[
                f"Core understanding of {request.chapter_title}",
                "Practical application skills",
                "Foundation for advanced topics"
            ]
        )
    
    async def generate_quiz(self, request: QuizRequest) -> QuizResponse:
        """Generate quiz questions using GPT-4."""
        num_questions = request.num_questions or 5
        
        system_prompt = """You are an expert quiz creator for educational content.
        Generate diverse, thought-provoking questions in JSON format."""
        
        user_prompt = f"""Create a quiz for the following chapter content:

Chapter: {request.chapter_title}
Content summary: {request.chapter_content[:3000] if request.chapter_content else 'General chapter content'}

Generate {num_questions} questions with this JSON structure:
{{
    "questions": [
        {{
            "question_number": 1,
            "question_text": "The question?",
            "question_type": "multiple_choice",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correct_answer": 0,
            "explanation": "Why this is correct",
            "points": 10
        }}
    ]
}}

Mix multiple_choice and true_false question types."""

        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.7
        )
        
        result = json.loads(response.choices[0].message.content)
        
        questions = [
            QuizQuestion(
                question_number=q["question_number"],
                question_text=q["question_text"],
                question_type=q.get("question_type", "multiple_choice"),
                options=q["options"],
                correct_answer=q["correct_answer"],
                explanation=q.get("explanation", ""),
                points=q.get("points", 10)
            )
            for q in result["questions"]
        ]
        
        return QuizResponse(
            chapter_title=request.chapter_title,
            questions=questions,
            total_points=sum(q.points for q in questions),
            time_limit_minutes=request.time_limit or len(questions) * 2
        )
    
    async def generate_image(self, request: ImageRequest) -> ImageResponse:
        """Generate image using DALL-E."""
        # For now, fall back to a placeholder since DALL-E costs money
        # In production, you'd use: await self.client.images.generate(...)
        
        from .mock import MockProvider
        mock = MockProvider()
        return await mock.generate_image(request)
