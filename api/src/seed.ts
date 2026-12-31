import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { AppModule } from './app.module';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const userModel = app.get<Model<any>>(getModelToken('User'));
  const bookModel = app.get<Model<any>>(getModelToken('Book'));
  const chapterModel = app.get<Model<any>>(getModelToken('Chapter'));
  const quizModel = app.get<Model<any>>(getModelToken('Quiz'));

  console.log('🌱 Starting database seed...');

  // Clear existing data
  await userModel.deleteMany({});
  await bookModel.deleteMany({});
  await chapterModel.deleteMany({});
  await quizModel.deleteMany({});

  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const teacher = await userModel.create({
    name: 'Jane Teacher',
    email: 'teacher@example.com',
    password: hashedPassword,
    role: 'teacher',
  });

  const student = await userModel.create({
    name: 'John Student',
    email: 'student@example.com',
    password: hashedPassword,
    role: 'student',
  });

  const admin = await userModel.create({
    name: 'Admin User',
    email: 'admin@example.com',
    password: hashedPassword,
    role: 'admin',
  });

  console.log('✅ Created users');

  // Create a sample book
  const book = await bookModel.create({
    title: 'Introduction to Web Development',
    description: 'A comprehensive guide to building modern web applications. This book covers HTML, CSS, JavaScript, and modern frameworks to help you become a proficient web developer.',
    author: teacher._id,
    status: 'published',
    targetAudience: 'Beginners to Intermediate',
    tags: ['web development', 'programming', 'javascript', 'html', 'css'],
    isPublic: true,
    chapterCount: 3,
  });

  console.log('✅ Created sample book');

  // Create chapters
  const chapters = [
    {
      book: book._id,
      chapterNumber: 1,
      title: 'Getting Started with HTML',
      content: `# Getting Started with HTML

## Overview

HTML (HyperText Markup Language) is the foundation of every web page. It provides the structure and content that browsers render into the websites we see and interact with daily.

## Learning Objectives

By the end of this chapter, you will be able to:

- Understand what HTML is and why it's important
- Create a basic HTML document structure
- Use common HTML elements effectively
- Build simple web pages from scratch

## Introduction

Welcome to the world of web development! HTML is where every web developer begins their journey. Whether you're building a simple personal blog or a complex web application, HTML provides the fundamental building blocks.

## Core Concepts

### The Document Structure

Every HTML document follows a basic structure:

\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>My First Page</title>
</head>
<body>
    <h1>Hello, World!</h1>
</body>
</html>
\`\`\`

### Common Elements

**Headings** - Used for titles and section headers (h1 through h6)
**Paragraphs** - The \`<p>\` element for text content
**Links** - The \`<a>\` element for navigation
**Images** - The \`<img>\` element for visual content
**Lists** - Ordered (\`<ol>\`) and unordered (\`<ul>\`) lists

## Practical Exercise

Create a simple "About Me" page with:
1. A main heading with your name
2. A paragraph about yourself
3. An unordered list of your hobbies
4. A link to your favorite website

## Summary

HTML forms the backbone of web development. Understanding its structure and elements is essential for building any web application.`,
      status: 'published',
      wordCount: 285,
    },
    {
      book: book._id,
      chapterNumber: 2,
      title: 'Styling with CSS',
      content: `# Styling with CSS

## Overview

CSS (Cascading Style Sheets) brings your HTML to life with colors, layouts, and visual effects. It separates presentation from content, making your code cleaner and more maintainable.

## Learning Objectives

By the end of this chapter, you will be able to:

- Apply styles to HTML elements
- Understand CSS selectors and specificity
- Create responsive layouts
- Use modern CSS features like Flexbox and Grid

## Introduction

If HTML is the skeleton of a web page, CSS is its skin and clothing. CSS allows you to transform plain HTML into beautiful, engaging user interfaces.

## Core Concepts

### Selectors

CSS uses selectors to target HTML elements:

\`\`\`css
/* Element selector */
p { color: blue; }

/* Class selector */
.highlight { background-color: yellow; }

/* ID selector */
#header { font-size: 24px; }
\`\`\`

### The Box Model

Every element is a rectangular box with:
- **Content** - The actual content
- **Padding** - Space inside the border
- **Border** - The edge of the element
- **Margin** - Space outside the border

### Flexbox

Modern layout made easy:

\`\`\`css
.container {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
\`\`\`

## Practical Exercise

Style the "About Me" page from Chapter 1:
1. Add a color scheme
2. Style the headings
3. Create a centered layout
4. Add hover effects to links

## Summary

CSS transforms plain HTML into polished, professional websites. Mastering CSS is crucial for any front-end developer.`,
      status: 'published',
      wordCount: 265,
    },
    {
      book: book._id,
      chapterNumber: 3,
      title: 'JavaScript Fundamentals',
      content: `# JavaScript Fundamentals

## Overview

JavaScript adds interactivity and dynamic behavior to web pages. It's the programming language of the web and essential for modern web development.

## Learning Objectives

By the end of this chapter, you will be able to:

- Write basic JavaScript code
- Understand variables, functions, and control flow
- Manipulate the DOM
- Handle user events

## Introduction

JavaScript turns static web pages into interactive experiences. From form validation to complex single-page applications, JavaScript powers the modern web.

## Core Concepts

### Variables and Data Types

\`\`\`javascript
// Variables
let name = "John";
const age = 25;
var oldStyle = "avoid this";

// Data types
let string = "Hello";
let number = 42;
let boolean = true;
let array = [1, 2, 3];
let object = { key: "value" };
\`\`\`

### Functions

\`\`\`javascript
// Function declaration
function greet(name) {
    return \`Hello, \${name}!\`;
}

// Arrow function
const add = (a, b) => a + b;
\`\`\`

### DOM Manipulation

\`\`\`javascript
// Select elements
const button = document.querySelector('#myButton');

// Add event listener
button.addEventListener('click', () => {
    alert('Button clicked!');
});

// Modify content
document.getElementById('output').textContent = 'Updated!';
\`\`\`

## Practical Exercise

Add interactivity to your "About Me" page:
1. Add a button that shows/hides your hobbies list
2. Create a simple form that displays a greeting
3. Add a dark mode toggle

## Summary

JavaScript is the key to creating dynamic, interactive web experiences. Combined with HTML and CSS, you now have the complete front-end toolkit.`,
      status: 'published',
      wordCount: 275,
    },
  ];

  await chapterModel.insertMany(chapters);
  console.log('✅ Created chapters');

  // Create a quiz
  const quiz = await quizModel.create({
    book: book._id,
    chapter: null,
    title: 'Web Development Fundamentals Quiz',
    description: 'Test your knowledge of HTML, CSS, and JavaScript basics',
    questions: [
      {
        questionNumber: 1,
        questionText: 'What does HTML stand for?',
        questionType: 'multiple_choice',
        options: [
          'Hyper Text Markup Language',
          'High Tech Modern Language',
          'Home Tool Markup Language',
          'Hyperlink Text Management Language',
        ],
        correctAnswer: 0,
        explanation: 'HTML stands for HyperText Markup Language, the standard language for creating web pages.',
        points: 10,
      },
      {
        questionNumber: 2,
        questionText: 'CSS is used for styling web pages.',
        questionType: 'true_false',
        options: ['True', 'False'],
        correctAnswer: 0,
        explanation: 'CSS (Cascading Style Sheets) is specifically designed for styling and layout of web pages.',
        points: 10,
      },
      {
        questionNumber: 3,
        questionText: 'Which CSS property is used to change the text color?',
        questionType: 'multiple_choice',
        options: ['text-color', 'font-color', 'color', 'text-style'],
        correctAnswer: 2,
        explanation: 'The "color" property in CSS is used to set the text color of an element.',
        points: 10,
      },
      {
        questionNumber: 4,
        questionText: 'What is the correct way to declare a variable in modern JavaScript?',
        questionType: 'multiple_choice',
        options: ['var x = 5;', 'let x = 5;', 'variable x = 5;', 'int x = 5;'],
        correctAnswer: 1,
        explanation: 'In modern JavaScript, "let" and "const" are preferred over "var" for variable declarations.',
        points: 10,
      },
      {
        questionNumber: 5,
        questionText: 'The DOM allows JavaScript to manipulate HTML elements.',
        questionType: 'true_false',
        options: ['True', 'False'],
        correctAnswer: 0,
        explanation: 'The Document Object Model (DOM) is a programming interface that allows scripts to dynamically access and update the content, structure, and style of HTML documents.',
        points: 10,
      },
    ],
    totalPoints: 50,
    timeLimitMinutes: 10,
    isActive: true,
    maxAttempts: 3,
  });

  console.log('✅ Created quiz');

  console.log('\\n🎉 Seed completed successfully!');
  console.log('\\n📝 Test accounts:');
  console.log('  Teacher: teacher@example.com / password123');
  console.log('  Student: student@example.com / password123');
  console.log('  Admin: admin@example.com / password123');

  await app.close();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
