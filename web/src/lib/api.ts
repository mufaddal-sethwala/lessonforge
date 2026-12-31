const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('token', token);
      } else {
        localStorage.removeItem('token');
      }
    }
  }

  getToken(): string | null {
    if (this.token) return this.token;
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('token');
    }
    return this.token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async login(email: string, password: string) {
    const result = await this.request<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(result.access_token);
    return result;
  }

  async register(name: string, email: string, password: string, role: string = 'student') {
    const result = await this.request<{ access_token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    this.setToken(result.access_token);
    return result;
  }

  logout() {
    this.setToken(null);
  }

  async getProfile() {
    return this.request<User>('/users/me');
  }

  // Books
  async getBooks() {
    return this.request<Book[]>('/books');
  }

  async getBook(id: string) {
    return this.request<Book>(`/books/${id}`);
  }

  async createBook(data: Partial<Book>) {
    return this.request<Book>('/books', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBook(id: string, data: Partial<Book>) {
    return this.request<Book>(`/books/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteBook(id: string) {
    return this.request<void>(`/books/${id}`, { method: 'DELETE' });
  }

  async generateBook(data: { topic: string; targetAudience?: string; numChapters?: number }) {
    return this.request<Book>('/books/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async exportBook(id: string, format: 'pdf' | 'slides') {
    return this.request<{ success: boolean; file_path: string; download_url: string }>(
      `/books/${id}/export?format=${format}`,
      { method: 'POST' }
    );
  }

  // Chapters
  async getChapters(bookId: string) {
    return this.request<Chapter[]>(`/chapters/book/${bookId}`);
  }

  async getChapter(id: string) {
    return this.request<Chapter>(`/chapters/${id}`);
  }

  async updateChapter(id: string, data: Partial<Chapter>) {
    return this.request<Chapter>(`/chapters/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async regenerateChapter(id: string) {
    return this.request<Chapter>(`/chapters/${id}/regenerate`, { method: 'POST' });
  }

  async generateChapterImage(id: string, description: string) {
    return this.request<Chapter>(`/chapters/${id}/generate-image`, {
      method: 'POST',
      body: JSON.stringify({ description }),
    });
  }

  // Quizzes
  async getQuizzes(bookId: string) {
    return this.request<Quiz[]>(`/quizzes/book/${bookId}`);
  }

  async getQuiz(id: string) {
    return this.request<Quiz>(`/quizzes/${id}`);
  }

  async generateQuiz(chapterId: string, numQuestions: number = 5) {
    return this.request<Quiz>('/quizzes/generate', {
      method: 'POST',
      body: JSON.stringify({ chapterId, numQuestions }),
    });
  }

  // Attempts
  async startAttempt(quizId: string) {
    return this.request<Attempt>('/attempts/start', {
      method: 'POST',
      body: JSON.stringify({ quizId }),
    });
  }

  async submitAttempt(attemptId: string, answers: { questionNumber: number; selectedAnswer: number }[]) {
    return this.request<Attempt>(`/attempts/${attemptId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  }

  async getMyAttempts() {
    return this.request<Attempt[]>('/attempts/my');
  }

  async getQuizAttempts(quizId: string) {
    return this.request<Attempt[]>(`/attempts/quiz/${quizId}`);
  }

  async getQuizStats(quizId: string) {
    return this.request<QuizStats>(`/attempts/quiz/${quizId}/stats`);
  }
}

export const api = new ApiClient();

// Types
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'teacher' | 'admin';
}

export interface Book {
  _id: string;
  title: string;
  description: string;
  author: { _id: string; name: string; email: string };
  status: 'draft' | 'generating' | 'published' | 'archived';
  coverImageUrl?: string;
  coverImageBase64?: string;
  targetAudience?: string;
  tags: string[];
  chapterCount: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  _id: string;
  book: string;
  chapterNumber: number;
  title: string;
  content: string;
  status: 'draft' | 'generating' | 'published';
  images: Array<{ description: string; imageBase64: string; placement: string }>;
  keyTakeaways: string[];
  wordCount: number;
}

export interface Quiz {
  _id: string;
  book: string;
  chapter?: string;
  title: string;
  description?: string;
  questions: QuizQuestion[];
  totalPoints: number;
  timeLimitMinutes?: number;
  isActive: boolean;
  maxAttempts: number;
}

export interface QuizQuestion {
  questionNumber: number;
  questionText: string;
  questionType: 'multiple_choice' | 'true_false';
  options: string[];
  correctAnswer?: number;
  explanation?: string;
  points: number;
}

export interface Attempt {
  _id: string;
  quiz: string | Quiz;
  student: string | User;
  answers: Array<{
    questionNumber: number;
    selectedAnswer: number;
    isCorrect: boolean;
    pointsEarned: number;
  }>;
  score: number;
  totalPoints: number;
  percentage: number;
  startedAt: string;
  completedAt?: string;
  isCompleted: boolean;
  attemptNumber: number;
}

export interface QuizStats {
  totalAttempts: number;
  averageScore: number;
  highestScore: number;
  passRate: number;
}
