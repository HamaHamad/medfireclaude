'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronUp, BookOpen, MessageSquare } from 'lucide-react';
import type { AIExplanation } from '@/types';
import { cn } from '@/lib/utils/helpers';

interface Props {
  explanation: AIExplanation;
  locale: 'en' | 'ar';
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge-${status}`}>
      {status}
    </span>
  );
}

export default function ExplanationCard({ explanation }: Props) {
  const t = useTranslations('report');
  const [showGlossary, setShowGlossary] = useState(false);
  const [showFields, setShowFields] = useState(true);

  return (
    <div className="space-y-5">
      {/* Human review flag */}
      {explanation.human_review_needed && (
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800">
          {t('humanReview')}
        </div>
      )}

      {/* Summary */}
      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-brand-500" />
          {t('explanation')}
        </p>
        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
          {explanation.summary}
        </p>
      </div>

      {/* Fields table */}
      {(explanation.fields_explained as unknown[]).length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowFields(!showFields)}
            className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900 w-full text-start"
          >
            {showFields ? (
              <ChevronUp className="w-4 h-4 text-brand-500 flex-shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-brand-500 flex-shrink-0" />
            )}
            {t('fields')}
          </button>

          {showFields && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-gray-100">
              <table className="min-w-full text-sm divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2.5 text-start text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {t('fieldName')}
                    </th>
                    <th className="px-4 py-2.5 text-start text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {t('fieldValue')}
                    </th>
                    <th className="px-4 py-2.5 text-start text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">
                      {t('fieldRange')}
                    </th>
                    <th className="px-4 py-2.5 text-start text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {t('fieldStatus')}
                    </th>
                    <th className="px-4 py-2.5 text-start text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">
                      {t('fieldNote')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 bg-white">
                  {(explanation.fields_explained as Array<{
                    name: string;
                    value: string;
                    unit: string | null;
                    reference_range: string | null;
                    status: string;
                    explanation: string;
                  }>).map((field, i) => (
                    <tr key={i} className={cn(i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50')}>
                      <td className="px-4 py-3 font-medium text-gray-900">{field.name}</td>
                      <td className="px-4 py-3 text-gray-700">
                        {field.value}
                        {field.unit ? <span className="text-gray-400 ms-1 text-xs">{field.unit}</span> : null}
                      </td>
                      <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">
                        {field.reference_range ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={field.status} />
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs leading-relaxed hidden md:table-cell max-w-xs">
                        {field.explanation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* What to discuss */}
      {(explanation.what_to_discuss as string[]).length > 0 && (
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2">{t('whatToDiscuss')}</p>
          <ul className="space-y-2">
            {(explanation.what_to_discuss as string[]).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand-50 flex items-center justify-center text-xs font-bold text-brand-600 mt-0.5">
                  {i + 1}
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Glossary */}
      {(explanation.glossary as unknown[]).length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowGlossary(!showGlossary)}
            className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900 w-full text-start"
          >
            <BookOpen className="w-4 h-4 text-brand-500 flex-shrink-0" />
            {t('glossary')}
            {showGlossary ? (
              <ChevronUp className="w-4 h-4 ms-auto" />
            ) : (
              <ChevronDown className="w-4 h-4 ms-auto" />
            )}
          </button>

          {showGlossary && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(explanation.glossary as Array<{ term: string; definition: string }>).map((item, i) => (
                <div key={i} className="rounded-lg bg-gray-50 px-4 py-3 border border-gray-100">
                  <p className="text-xs font-bold text-brand-700 mb-1">{item.term}</p>
                  <p className="text-xs text-gray-600 leading-relaxed">{item.definition}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
