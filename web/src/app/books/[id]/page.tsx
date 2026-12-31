'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api, Book, Chapter, Quiz } from '@/lib/api';
import Navbar from '@/components/Navbar';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen,
  Edit,
  Download,
  FileText,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Presentation,
} from 'lucide-react';

export default function BookViewPage() {
  const { user, loading: authLoading, isTeacher, isAdmin } = useAuth();
  const router = useRouter();
  const params = useParams();
  const bookId = params.id as string;

  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [currentChapter, setCurrentChapter] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user && bookId) {
      loadBook();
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
    } catch (error) {
      console.error('Failed to load book:', error);
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'pdf' | 'slides') => {
    setExporting(true);
    try {
      const result = await api.exportBook(bookId, format);
      window.open(`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:8000'}${result.download_url}`, '_blank');
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExporting(false);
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

  const chapter = chapters[currentChapter];
  const isOwner = book.author?._id === user.id;
  const canEdit = isOwner || isAdmin;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Book Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between">
            <div className="flex items-start space-x-4">
              {book.coverImageBase64 ? (
                <img
                  src={`data:image/png;base64,${book.coverImageBase64}`}
                  alt={book.title}
                  className="w-24 h-32 object-cover rounded-lg shadow"
                />
              ) : (
                <div className="w-24 h-32 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
                  <BookOpen className="h-10 w-10 text-white/50" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{book.title}</h1>
                <p className="text-gray-600 mt-1">{book.description}</p>
                <p className="text-sm text-gray-500 mt-2">
                  By {book.author?.name || 'Unknown'} • {chapters.length} chapters
                </p>
                {book.tags && book.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {book.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-4 md:mt-0">
              {canEdit && (
                <Link
                  href={`/books/${bookId}/edit`}
                  className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Link>
              )}
              <button
                onClick={() => handleExport('pdf')}
                disabled={exporting}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                PDF
              </button>
              <button
                onClick={() => handleExport('slides')}
                disabled={exporting}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                <Presentation className="h-4 w-4 mr-2" />
                Slides
              </button>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Table of Contents */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-4 sticky top-24">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Contents
              </h2>
              <nav className="space-y-1">
                {chapters.map((ch, index) => (
                  <button
                    key={ch._id}
                    onClick={() => setCurrentChapter(index)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                      currentChapter === index
                        ? 'bg-primary-100 text-primary-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {ch.chapterNumber}. {ch.title}
                  </button>
                ))}
              </nav>

              {quizzes.length > 0 && (
                <>
                  <h3 className="font-semibold text-gray-900 mt-6 mb-3 flex items-center">
                    <HelpCircle className="h-5 w-5 mr-2" />
                    Quizzes
                  </h3>
                  <nav className="space-y-1">
                    {quizzes.map((quiz) => (
                      <Link
                        key={quiz._id}
                        href={`/books/${bookId}/quiz?quizId=${quiz._id}`}
                        className="block px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-100"
                      >
                        {quiz.title}
                      </Link>
                    ))}
                  </nav>
                </>
              )}
            </div>
          </div>

          {/* Chapter Content */}
          <div className="lg:col-span-3">
            {chapter ? (
              <div className="bg-white rounded-lg shadow-md">
                <div className="a4-page markdown-content">
                  <h1>Chapter {chapter.chapterNumber}: {chapter.title}</h1>
                  <ReactMarkdown>{chapter.content}</ReactMarkdown>

                  {/* Chapter Images */}
                  {chapter.images && chapter.images.length > 0 && (
                    <div className="mt-8 space-y-6">
                      {chapter.images.map((img, index) => (
                        <figure key={index} className="text-center">
                          <img
                            src={`data:image/png;base64,${img.imageBase64}`}
                            alt={img.description}
                            className="mx-auto rounded-lg shadow-md max-w-full"
                          />
                          <figcaption className="text-sm text-gray-500 mt-2">
                            {img.description}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                </div>

                {/* Navigation */}
                <div className="border-t px-6 py-4 flex justify-between items-center">
                  <button
                    onClick={() => setCurrentChapter((prev) => Math.max(0, prev - 1))}
                    disabled={currentChapter === 0}
                    className="flex items-center px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
                  >
                    <ChevronLeft className="h-5 w-5 mr-1" />
                    Previous
                  </button>
                  <span className="text-sm text-gray-500">
                    Chapter {currentChapter + 1} of {chapters.length}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentChapter((prev) => Math.min(chapters.length - 1, prev + 1))
                    }
                    disabled={currentChapter === chapters.length - 1}
                    className="flex items-center px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-5 w-5 ml-1" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600">No chapters available</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
