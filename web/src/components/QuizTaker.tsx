'use client';

import { useState } from 'react';
import { Quiz, Attempt, api } from '@/lib/api';
import { CheckCircle, XCircle, Clock, Award } from 'lucide-react';

interface QuizTakerProps {
  quiz: Quiz;
  onComplete: (attempt: Attempt) => void;
}

export default function QuizTaker({ quiz, onComplete }: QuizTakerProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Attempt | null>(null);

  const startQuiz = async () => {
    try {
      const attempt = await api.startAttempt(quiz._id);
      setAttemptId(attempt._id);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An error occurred';
      alert(errorMessage);
    }
  };

  const selectAnswer = (questionNumber: number, answerIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionNumber]: answerIndex }));
  };

  const submitQuiz = async () => {
    if (!attemptId) return;

    setSubmitting(true);
    try {
      const answerArray = Object.entries(answers).map(([qNum, answer]) => ({
        questionNumber: parseInt(qNum),
        selectedAnswer: answer,
      }));

      const attempt = await api.submitAttempt(attemptId, answerArray);
      setResult(attempt);
      onComplete(attempt);
    } catch (error) {
      console.error('Failed to submit quiz:', error);
    } finally {
      setSubmitting(false);
    }
  };

  if (!attemptId) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">{quiz.title}</h2>
        {quiz.description && (
          <p className="text-gray-600 mb-6">{quiz.description}</p>
        )}
        <div className="flex justify-center space-x-8 mb-8 text-sm text-gray-500">
          <div className="flex items-center">
            <Clock className="h-5 w-5 mr-2" />
            {quiz.timeLimitMinutes ? `${quiz.timeLimitMinutes} minutes` : 'No time limit'}
          </div>
          <div className="flex items-center">
            <Award className="h-5 w-5 mr-2" />
            {quiz.totalPoints} points
          </div>
        </div>
        <p className="text-sm text-gray-500 mb-6">
          {quiz.questions.length} questions • Max {quiz.maxAttempts} attempt{quiz.maxAttempts !== 1 ? 's' : ''}
        </p>
        <button
          onClick={startQuiz}
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
        >
          Start Quiz
        </button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-4 ${
            result.percentage >= 60 ? 'bg-green-100' : 'bg-red-100'
          }`}>
            {result.percentage >= 60 ? (
              <CheckCircle className="h-10 w-10 text-green-600" />
            ) : (
              <XCircle className="h-10 w-10 text-red-600" />
            )}
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Quiz Complete!</h2>
          <p className="text-lg text-gray-600 mt-2">
            Score: {result.score} / {result.totalPoints} ({result.percentage}%)
          </p>
        </div>

        <div className="space-y-4">
          {result.answers.map((answer) => {
            const question = quiz.questions.find((q) => q.questionNumber === answer.questionNumber);
            if (!question) return null;

            return (
              <div
                key={answer.questionNumber}
                className={`p-4 rounded-lg border ${
                  answer.isCorrect ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                }`}
              >
                <div className="flex items-start">
                  {answer.isCorrect ? (
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 mr-2 mt-0.5 flex-shrink-0" />
                  )}
                  <div>
                    <p className="font-medium text-gray-900">{question.questionText}</p>
                    <p className="text-sm text-gray-600 mt-1">
                      Your answer: {question.options[answer.selectedAnswer]}
                    </p>
                    {!answer.isCorrect && question.correctAnswer !== undefined && (
                      <p className="text-sm text-green-600 mt-1">
                        Correct answer: {question.options[question.correctAnswer]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm text-gray-500">
            Question {currentQuestion + 1} of {quiz.questions.length}
          </span>
          <span className="text-sm font-medium text-primary-600">
            {question.points} points
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-600 h-2 rounded-full transition-all"
            style={{ width: `${((currentQuestion + 1) / quiz.questions.length) * 100}%` }}
          />
        </div>
      </div>

      <h3 className="text-lg font-medium text-gray-900 mb-6">{question.questionText}</h3>

      <div className="space-y-3 mb-8">
        {question.options.map((option, index) => (
          <button
            key={index}
            onClick={() => selectAnswer(question.questionNumber, index)}
            className={`w-full p-4 text-left rounded-lg border-2 transition-colors ${
              answers[question.questionNumber] === index
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-sm font-medium mr-3">
              {String.fromCharCode(65 + index)}
            </span>
            {option}
          </button>
        ))}
      </div>

      <div className="flex justify-between">
        <button
          onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
          disabled={currentQuestion === 0}
          className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
        >
          Previous
        </button>

        {currentQuestion < quiz.questions.length - 1 ? (
          <button
            onClick={() => setCurrentQuestion((prev) => prev + 1)}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            Next
          </button>
        ) : (
          <button
            onClick={submitQuiz}
            disabled={submitting || Object.keys(answers).length < quiz.questions.length}
            className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Quiz'}
          </button>
        )}
      </div>
    </div>
  );
}
