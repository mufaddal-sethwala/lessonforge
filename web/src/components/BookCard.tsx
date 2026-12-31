'use client';

import Link from 'next/link';
import { Book } from '@/lib/api';
import { BookOpen, Edit, Eye, Loader2 } from 'lucide-react';

interface BookCardProps {
  book: Book;
  showEdit?: boolean;
}

export default function BookCard({ book, showEdit = false }: BookCardProps) {
  const isGenerating = book.status === 'generating';

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <div className="aspect-[3/4] bg-gradient-to-br from-primary-500 to-primary-700 relative">
        {book.coverImageBase64 ? (
          <img
            src={`data:image/png;base64,${book.coverImageBase64}`}
            alt={book.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="h-20 w-20 text-white/50" />
          </div>
        )}
        {isGenerating && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="text-center text-white">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
              <span className="text-sm">Generating...</span>
            </div>
          </div>
        )}
        <div className="absolute top-2 right-2">
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium ${
              book.status === 'published'
                ? 'bg-green-100 text-green-800'
                : book.status === 'generating'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {book.status}
          </span>
        </div>
      </div>
      
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 truncate">{book.title}</h3>
        <p className="text-sm text-gray-500 mt-1 line-clamp-2">{book.description}</p>
        
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-gray-400">
            {book.chapterCount} chapter{book.chapterCount !== 1 ? 's' : ''}
          </span>
          
          <div className="flex space-x-2">
            <Link
              href={`/books/${book._id}`}
              className="flex items-center px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md text-gray-700"
            >
              <Eye className="h-4 w-4 mr-1" />
              View
            </Link>
            {showEdit && !isGenerating && (
              <Link
                href={`/books/${book._id}/edit`}
                className="flex items-center px-3 py-1.5 text-sm bg-primary-100 hover:bg-primary-200 rounded-md text-primary-700"
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
