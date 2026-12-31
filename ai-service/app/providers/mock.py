"""Mock AI Provider for development and testing without API keys."""
import asyncio
import base64
import io
import random
from PIL import Image, ImageDraw, ImageFont
from typing import List

from .base import AIProvider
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


class MockProvider(AIProvider):
    """
    Mock provider that generates deterministic placeholder content.
    
    This allows the application to run fully functional without any
    API keys, perfect for demos, testing, and development.
    """
    
    @property
    def name(self) -> str:
        return "mock"
    
    async def generate_outline(self, request: OutlineRequest) -> OutlineResponse:
        """Generate a mock book outline based on the topic."""
        await asyncio.sleep(0.5)  # Simulate processing time
        
        topic = request.topic
        num_chapters = request.num_chapters or 5
        
        chapters = []
        chapter_topics = self._generate_chapter_topics(topic, num_chapters)
        
        for i, (title, description) in enumerate(chapter_topics, 1):
            chapters.append(ChapterOutline(
                chapter_number=i,
                title=title,
                description=description,
                estimated_pages=random.randint(3, 8),
                key_concepts=[f"Concept {j}" for j in range(1, 4)]
            ))
        
        return OutlineResponse(
            title=f"Complete Guide to {topic}",
            description=f"A comprehensive exploration of {topic}, designed for learners "
                       f"at all levels. This book covers fundamental concepts through "
                       f"advanced applications with practical examples and exercises.",
            target_audience=request.target_audience or "General learners",
            chapters=chapters,
            estimated_total_pages=sum(c.estimated_pages for c in chapters)
        )
    
    async def generate_chapter(self, request: ChapterRequest) -> ChapterResponse:
        """Generate mock chapter content with realistic structure."""
        await asyncio.sleep(1.0)  # Simulate generation time
        
        content = self._generate_chapter_content(
            request.chapter_title,
            request.chapter_description,
            request.book_title
        )
        
        image_suggestions = [
            ImageSuggestion(
                description=f"Illustration showing key concept of {request.chapter_title}",
                placement="after_introduction",
                style="educational diagram"
            ),
            ImageSuggestion(
                description=f"Visual example demonstrating {request.chapter_title} in practice",
                placement="mid_chapter",
                style="realistic illustration"
            )
        ]
        
        return ChapterResponse(
            content=content,
            word_count=len(content.split()),
            image_suggestions=image_suggestions,
            key_takeaways=[
                f"Understanding the fundamentals of {request.chapter_title}",
                f"Practical applications and examples",
                f"Common challenges and solutions"
            ]
        )
    
    async def generate_quiz(self, request: QuizRequest) -> QuizResponse:
        """Generate mock quiz questions based on chapter content."""
        await asyncio.sleep(0.5)
        
        num_questions = request.num_questions or 5
        questions = []
        
        for i in range(1, num_questions + 1):
            question_type = random.choice(["multiple_choice", "true_false"])
            
            if question_type == "multiple_choice":
                options = [
                    f"Option A for question {i}",
                    f"Option B for question {i}",
                    f"Option C for question {i}",
                    f"Option D for question {i}"
                ]
                correct_answer = random.randint(0, 3)
            else:
                options = ["True", "False"]
                correct_answer = random.randint(0, 1)
            
            questions.append(QuizQuestion(
                question_number=i,
                question_text=f"Sample question {i} about {request.chapter_title}?",
                question_type=question_type,
                options=options,
                correct_answer=correct_answer,
                explanation=f"This tests understanding of key concept {i} from the chapter.",
                points=10
            ))
        
        return QuizResponse(
            chapter_title=request.chapter_title,
            questions=questions,
            total_points=sum(q.points for q in questions),
            time_limit_minutes=request.time_limit or len(questions) * 2
        )
    
    async def generate_image(self, request: ImageRequest) -> ImageResponse:
        """Generate a placeholder image with the description text."""
        await asyncio.sleep(0.3)
        
        # Create a placeholder image with Pillow
        width = request.width or 800
        height = request.height or 600
        
        # Create gradient background
        img = Image.new('RGB', (width, height))
        draw = ImageDraw.Draw(img)
        
        # Generate a pleasant gradient based on description hash
        seed = hash(request.description) % 1000
        random.seed(seed)
        
        color1 = (random.randint(100, 200), random.randint(100, 200), random.randint(150, 255))
        color2 = (random.randint(50, 150), random.randint(50, 150), random.randint(100, 200))
        
        for y in range(height):
            ratio = y / height
            r = int(color1[0] * (1 - ratio) + color2[0] * ratio)
            g = int(color1[1] * (1 - ratio) + color2[1] * ratio)
            b = int(color1[2] * (1 - ratio) + color2[2] * ratio)
            draw.line([(0, y), (width, y)], fill=(r, g, b))
        
        # Add decorative elements
        for _ in range(5):
            x = random.randint(0, width)
            y = random.randint(0, height)
            size = random.randint(20, 100)
            alpha_color = (*color1, 50)
            draw.ellipse([x-size, y-size, x+size, y+size], outline=color1, width=2)
        
        # Add text overlay
        try:
            font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 20)
            small_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
        except:
            font = ImageFont.load_default()
            small_font = font
        
        # Draw semi-transparent rectangle for text
        text_box_height = 120
        draw.rectangle(
            [(20, height - text_box_height - 20), (width - 20, height - 20)],
            fill=(0, 0, 0, 180)
        )
        
        # Add description text (wrapped)
        words = request.description.split()
        lines = []
        current_line = []
        for word in words:
            current_line.append(word)
            if len(' '.join(current_line)) > 50:
                lines.append(' '.join(current_line[:-1]))
                current_line = [word]
        if current_line:
            lines.append(' '.join(current_line))
        
        y_text = height - text_box_height
        draw.text((30, y_text), "[AI Generated Placeholder]", fill=(255, 255, 255), font=small_font)
        for i, line in enumerate(lines[:3]):
            draw.text((30, y_text + 25 + i * 25), line, fill=(255, 255, 255), font=font)
        
        # Add "LessonForge" watermark
        draw.text((width - 120, 20), "LessonForge", fill=(255, 255, 255, 128), font=small_font)
        
        # Convert to base64
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        image_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        random.seed()  # Reset random seed
        
        return ImageResponse(
            image_base64=image_base64,
            mime_type="image/png",
            width=width,
            height=height,
            description=request.description
        )
    
    def _generate_chapter_topics(self, topic: str, num_chapters: int) -> List[tuple]:
        """Generate logical chapter progression for a topic."""
        base_topics = [
            (f"Introduction to {topic}", f"An overview of {topic} and its importance"),
            (f"Fundamentals of {topic}", f"Core concepts and building blocks"),
            (f"Key Principles of {topic}", f"Essential principles every learner should know"),
            (f"Practical Applications of {topic}", f"Real-world uses and examples"),
            (f"Advanced Concepts in {topic}", f"Taking your knowledge to the next level"),
            (f"Common Challenges in {topic}", f"Obstacles and how to overcome them"),
            (f"Best Practices for {topic}", f"Industry standards and recommendations"),
            (f"Future Trends in {topic}", f"What's next and emerging developments"),
            (f"Case Studies in {topic}", f"Learning from real examples"),
            (f"Mastering {topic}", f"Putting it all together"),
        ]
        return base_topics[:num_chapters]
    
    def _generate_chapter_content(self, title: str, description: str, book_title: str) -> str:
        """Generate realistic chapter content structure."""
        return f"""# {title}

## Overview

{description}

This chapter explores the essential aspects of {title.lower()}, providing you with 
a solid foundation for understanding and applying these concepts in practice.

## Learning Objectives

By the end of this chapter, you will be able to:

- Understand the fundamental principles discussed
- Apply key concepts to real-world scenarios
- Recognize common patterns and best practices
- Evaluate different approaches and their trade-offs

## Introduction

Welcome to this exploration of {title.lower()}. As part of our journey through 
"{book_title}", this chapter builds upon previous concepts while introducing 
new ideas that will expand your understanding.

The importance of this topic cannot be overstated. In today's rapidly evolving 
landscape, having a strong grasp of these fundamentals is essential for success.

## Core Concepts

### Understanding the Basics

Every complex system is built upon simple foundations. Here, we'll examine the 
building blocks that make up our understanding of this subject.

**Key Point 1:** The first thing to understand is that all concepts are 
interconnected. What we learn here will apply throughout our studies.

**Key Point 2:** Practice is essential. Theory without application remains 
abstract and difficult to retain.

**Key Point 3:** Questions drive learning. Never hesitate to ask "why" when 
encountering new information.

### Practical Framework

To effectively apply what we learn, we need a structured approach:

1. **Observe** - Pay attention to examples and demonstrations
2. **Analyze** - Break down complex ideas into manageable parts
3. **Practice** - Apply concepts in controlled environments
4. **Reflect** - Consider what worked and what could improve
5. **Iterate** - Continuously refine your understanding

## Real-World Applications

Understanding theory is important, but seeing how concepts apply in practice 
brings them to life. Consider these scenarios:

**Scenario 1:** Imagine you're faced with a common challenge in this field. 
How would you apply the principles we've discussed?

**Scenario 2:** Think about a time when you encountered something related to 
this topic. How does your new knowledge change your perspective?

## Common Mistakes to Avoid

Learning often involves making mistakes, but we can accelerate progress by 
being aware of common pitfalls:

- **Rushing through fundamentals** - Take time to build a solid foundation
- **Ignoring context** - Always consider the broader picture
- **Memorizing without understanding** - Focus on comprehension over rote learning
- **Working in isolation** - Engage with others and seek feedback

## Summary

In this chapter, we've explored {title.lower()} in depth. We covered the 
fundamental concepts, examined practical applications, and identified 
common challenges to avoid.

Remember that learning is a journey, not a destination. The concepts 
introduced here will continue to develop as you progress through the 
remaining chapters and apply your knowledge in practice.

## Review Questions

1. What are the three key points discussed in the Core Concepts section?
2. Describe the five-step practical framework in your own words.
3. Why is it important to avoid working in isolation when learning?

## Further Reading

For those interested in exploring this topic further, consider:

- Academic resources on the subject
- Online tutorials and interactive exercises
- Community forums and discussion groups
- Hands-on projects and experiments

---

*Continue to the next chapter to build upon these foundations.*
"""
