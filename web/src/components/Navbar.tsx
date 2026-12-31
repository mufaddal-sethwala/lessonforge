'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { BookOpen, LogOut, User, Library, GraduationCap } from 'lucide-react';

export default function Navbar() {
  const { user, logout, isTeacher, isAdmin } = useAuth();

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/dashboard" className="flex items-center space-x-2">
              <BookOpen className="h-8 w-8 text-primary-600" />
              <span className="text-xl font-bold text-gray-900">LessonForge</span>
            </Link>
            
            <div className="hidden md:flex ml-10 space-x-4">
              {(isTeacher || isAdmin) && (
                <Link
                  href="/dashboard"
                  className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                >
                  My Books
                </Link>
              )}
              <Link
                href="/library"
                className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 flex items-center"
              >
                <Library className="h-4 w-4 mr-1" />
                Library
              </Link>
              <Link
                href="/my-learning"
                className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 flex items-center"
              >
                <GraduationCap className="h-4 w-4 mr-1" />
                My Learning
              </Link>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {user && (
              <>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span>{user.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-primary-100 text-primary-700 capitalize">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                >
                  <LogOut className="h-4 w-4 mr-1" />
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
