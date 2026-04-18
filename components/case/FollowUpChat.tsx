'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Send, Loader2, MessageSquare, AlertTriangle } from 'lucide-react';
import type { Question } from '@/types';
import { cn } from '@/lib/utils/helpers';

interface Props {
  caseId: string;
  locale: 'en' | 'ar';
  initialQuestions: Question[];
}

export default function FollowUpChat({ caseId, locale, initialQuestions }: Props) {
  const t = useTranslations('questions');
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    setLoading(true);
    setError(null);

    // Optimistic UI — add pending question immediately
    const optimisticQ: Question = {
      id: `optimistic-${Date.now()}`,
      case_id: caseId,
      user_id: '',
      question,
      answer: null,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setQuestions((prev) => [...prev, optimisticQ]);
    setInput('');

    try {
      const res = await fetch(`/api/cases/${caseId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, locale }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? 'Failed to get answer');
      }

      // Replace optimistic with real answer
      setQuestions((prev) =>
        prev.map((q) => (q.id === optimisticQ.id ? json.data : q))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      // Remove optimistic Q on error
      setQuestions((prev) => prev.filter((q) => q.id !== optimisticQ.id));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6 space-y-5">
      <div className="flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-brand-500" />
        <h2 className="font-semibold text-gray-900">{t('title')}</h2>
      </div>

      {/* Disclaimer */}
      <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2 border border-amber-100">
        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
        {t('disclaimer')}
      </div>

      {/* Q&A History */}
      <div className="space-y-4 max-h-96 overflow-y-auto scrollbar-thin">
        {questions.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">{t('noQuestions')}</p>
        ) : (
          questions.map((q) => (
            <div key={q.id} className="space-y-2">
              {/* User question bubble */}
              <div className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-br-md bg-brand-500 px-4 py-2.5 text-sm text-white shadow-sm">
                  {q.question}
                </div>
              </div>

              {/* Answer bubble */}
              {q.status === 'pending' ? (
                <div className="flex items-center gap-2 text-xs text-gray-400 px-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {t('thinking')}
                </div>
              ) : q.answer ? (
                <div className="flex justify-start">
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl rounded-bl-md px-4 py-2.5 text-sm shadow-sm',
                      q.status === 'failed'
                        ? 'bg-red-50 text-red-700 border border-red-100'
                        : 'bg-gray-100 text-gray-800'
                    )}
                  >
                    <p className="whitespace-pre-line leading-relaxed">{q.answer}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      {new Date(q.created_at).toLocaleTimeString(
                        locale === 'ar' ? 'ar-SA' : 'en-US',
                        { hour: '2-digit', minute: '2-digit' }
                      )}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {/* Input form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('placeholder')}
          disabled={loading}
          maxLength={1000}
          className="input flex-1"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="btn-primary px-3"
          aria-label={t('send')}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4 rtl-flip" />
          )}
        </button>
      </form>
    </div>
  );
}
