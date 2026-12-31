'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api, Book, Chapter, Quiz } from '@/lib/api';
import { getSocket, subscribeToBook } from '@/lib/socket';
import Navbar from '@/components/Navbar';
import ChapterEditor from '@/components/ChapterEditor';
import {
  BookOpen,
  Save,
  Eye,
  Plus,
  Trash2,
  Settings,
  Sparkles,
  Loader2,
  ChevronDown,
} from 'lucide-react';

export default function BookEditPage() {
  const { user, loading: authLoading, isTeacher, isAdmin } = useAuth();
  const router = useRouter();
  const params = useParams();
  const bookId = params.id as string;

  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);

  // Book settings form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [status, setStatus] = useState<'draft' | 'published'>('draft');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user && bookId) {
      loadBook();
      subscribeToBook(bookId);
      setupSocketListeners();
    }
  }, [user, bookId]);

  const loadBook = async () => {
    try {
      const [bookData, chaptersData, quizzesData] = await Promise.all([
        api.getBook(bookId),
        api.getChapters(bookId),
        api.getQuizzes(bookId),
      ]);
      setBook(bookData);
      setChapters(chaptersData);
      setQuizzes(quizzesData);
      setTitle(bookData.title);
      setDescription(bookData.description || '');
      setIsPublic(bookData.isPublic);
      setStatus(bookData.status === 'published' ? 'published' : 'draft');

      if (chaptersData.length > 0) {
        setSelectedChapter(chaptersData[0]._id);
      }
    } catch (error) {
      console.error('Failed to load book:', error);
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const setupSocketListeners = () => {
    const socket = getSocket();

    socket.on('book:generation:progress', (data: { message: string }) => {
      console.log('Generation progress:', data.message);
    });
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const updated = await api.updateBook(bookId, {
        title,
        description,
        isPublic,
        status,
      });
      setBook(updated);
      setShowSettings(false);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleChapterUpdate = (updated: Chapter) => {
    setChapters((prev) =>
      prev.map((ch) => (ch._id === updated._id ? updated : ch))
    );
  };

  const handleGenerateQuiz = async (chapterId: string) => {
    setGeneratingQuiz(true);
    try {
      const quiz = await api.generateQuiz(chapterId, 5);
      setQuizzes((prev) => [...prev, quiz]);
    } catch (error) {
      console.error('Failed to generate quiz:', error);
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!confirm('Delete this quiz?')) return;
    try {
      await api.getQuiz(quizId); // This would be a delete call in real API
      setQuizzes((prev) => prev.filter((q) => q._id !== quizId));
    } catch (error) {
      console.error('Failed to delete quiz:', error);
    }
  };

  if (authLoading || loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (!book) {
    return null;
  }

  const selectedChapterData = chapters.find((ch) => ch._id === selectedChapter);

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <BookOpen className="h-8 w-8 text-primary-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">{book.title}</h1>
                <p className="text-sm text-gray-500">
                  {chapters.length} chapters • {book.status}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Link
                href={`/books/${bookId}`}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Link>
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                <Settings className="h-4 w-4 mr-2" />
                Settings
                <ChevronDown className={`h-4 w-4 ml-1 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {/* Settings Panel */}
          {showSettings && (
            <div className="mt-4 pt-4 border-t">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isPublic"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="isPublic" className="text-sm text-gray-700">
                    Make this book public in the library
                  </label>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Settings
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Chapters Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-lg shadow-md p-4">
              <h2 className="font-semibold text-gray-900 mb-3">Chapters</h2>
              <nav className="space-y-1">
                {chapters.map((chapter) => (
                  <button
                    key={chapter._id}
                    onClick={() => setSelectedChapter(chapter._id)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                      selectedChapter === chapter._id
                        ? 'bg-primary-100 text-primary-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {chapter.chapterNumber}. {chapter.title}
                  </button>
                ))}
              </nav>
            </div>

            {/* Quizzes */}
            <div className="bg-white rounded-lg shadow-md p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-gray-900">Quizzes</h2>
                {selectedChapterData && (
                  <button
                    onClick={() => handleGenerateQuiz(selectedChapterData._id)}
                    disabled={generatingQuiz}
                    className="text-primary-600 hover:text-primary-700"
                    title="Generate quiz for selected chapter"
                  >
                    {generatingQuiz ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Sparkles className="h-5 w-5" />
                    )}
                  </button>
                )}
              </div>
              <nav className="space-y-1">
                {quizzes.map((quiz) => (
                  <div
                    key={quiz._id}
                    className="flex items-center justify-between px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100"
                  >
                    <span className="truncate">{quiz.title}</span>
                    <span className="text-xs text-gray-400">
                      {quiz.questions.length} Q
                    </span>
                  </div>
                ))}
                {quizzes.length === 0 && (
                  <p className="text-sm text-gray-500 text-center py-2">
                    No quizzes yet
                  </p>
                )}
              </nav>
            </div>
          </div>

          {/* Chapter Editor */}
          <div className="lg:col-span-3">
            {selectedChapterData ? (
              <ChapterEditor
                chapter={selectedChapterData}
                onUpdate={handleChapterUpdate}
              />
            ) : (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600">Select a chapter to edit</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
