'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api, Attempt } from '@/lib/api';
import Navbar from '@/components/Navbar';
import { GraduationCap, Loader2, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function MyLearningPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      loadAttempts();
    }
  }, [user]);

  const loadAttempts = async () => {
    try {
      const data = await api.getMyAttempts();
      setAttempts(data);
    } catch (error) {
      console.error('Failed to load attempts:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  const completedAttempts = attempts.filter((a) => a.isCompleted);
  const averageScore =
    completedAttempts.length > 0
      ? Math.round(
          completedAttempts.reduce((sum, a) => sum + a.percentage, 0) / completedAttempts.length
        )
      : 0;
  const passedCount = completedAttempts.filter((a) => a.percentage >= 60).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <GraduationCap className="h-7 w-7 mr-2 text-primary-600" />
            My Learning
          </h1>
          <p className="text-gray-600">Track your progress and quiz results</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-500 mb-1">Quizzes Taken</div>
            <div className="text-3xl font-bold text-gray-900">{completedAttempts.length}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-500 mb-1">Average Score</div>
            <div className="text-3xl font-bold text-gray-900">{averageScore}%</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-500 mb-1">Passed</div>
            <div className="text-3xl font-bold text-green-600">
              {passedCount} / {completedAttempts.length}
            </div>
          </div>
        </div>

        {/* Attempts List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
          </div>
        ) : attempts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <GraduationCap className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No quiz attempts yet</h3>
            <p className="text-gray-600">
              Browse the library and take quizzes to track your progress
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b bg-gray-50">
              <h2 className="font-semibold text-gray-900">Quiz History</h2>
            </div>
            <div className="divide-y">
              {attempts.map((attempt) => {
                const quiz = typeof attempt.quiz === 'object' ? attempt.quiz : null;
                return (
                  <div key={attempt._id} className="px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      {attempt.isCompleted ? (
                        attempt.percentage >= 60 ? (
                          <CheckCircle className="h-8 w-8 text-green-500" />
                        ) : (
                          <XCircle className="h-8 w-8 text-red-500" />
                        )
                      ) : (
                        <Clock className="h-8 w-8 text-yellow-500" />
                      )}
                      <div>
                        <h3 className="font-medium text-gray-900">
                          {quiz?.title || 'Quiz'}
                        </h3>
                        <p className="text-sm text-gray-500">
                          Attempt #{attempt.attemptNumber} •{' '}
                          {attempt.isCompleted
                            ? new Date(attempt.completedAt!).toLocaleDateString()
                            : 'In progress'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {attempt.isCompleted ? (
                        <>
                          <div className="text-2xl font-bold text-gray-900">
                            {attempt.percentage}%
                          </div>
                          <div className="text-sm text-gray-500">
                            {attempt.score} / {attempt.totalPoints} points
                          </div>
                        </>
                      ) : (
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
                          In Progress
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
