'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Loader2, FolderPlus } from 'lucide-react';

export default function NewCasePage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), notes: notes.trim() }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? t('common.error'));
        setLoading(false);
        return;
      }

      router.push(`/${locale}/dashboard/cases/${json.data.id}`);
      router.refresh();
    } catch {
      setError(t('common.error'));
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center">
          <FolderPlus className="w-5 h-5 text-white" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">{t('cases.new')}</h1>
      </div>

      <div className="card p-6">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="title" className="label">{t('cases.title')}</label>
            <input
              id="title"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('cases.titlePlaceholder')}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="notes" className="label">
              {t('cases.notes')}
              <span className="text-gray-400 font-normal ms-1">({t('common.or')} {t('common.cancel').toLowerCase()})</span>
            </label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('cases.notesPlaceholder')}
              className="input resize-none"
            />
          </div>

          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={() => router.back()}
              className="btn-secondary"
            >
              {t('common.cancel')}
            </button>
            <button type="submit" disabled={loading || !title.trim()} className="btn-primary">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
