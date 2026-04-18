import { createClient } from '@/lib/supabase/server';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { FileText, Download, Plus, ArrowLeft } from 'lucide-react';
import ExplanationCard from '@/components/report/ExplanationCard';
import FollowUpChat from '@/components/case/FollowUpChat';
import DisclaimerBanner from '@/components/report/DisclaimerBanner';
import type { AIExplanation } from '@/types';

interface Props {
  params: Promise<{ locale: string; caseId: string }>;
}

export default async function CaseDetailPage({ params }: Props) {
  const { locale, caseId } = await params;
  const t = await getTranslations();
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  const { data: medCase } = await supabase
    .from('cases')
    .select(`
      *,
      reports (
        id, file_name, file_type, file_size, status, created_at,
        ai_explanations (*)
      ),
      questions (id, question, answer, status, created_at)
    `)
    .eq('id', caseId)
    .eq('user_id', user!.id)
    .single();

  if (!medCase) notFound();

  const reports = medCase.reports ?? [];
  const questions = medCase.questions ?? [];

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href={`/${locale}/dashboard`}
        className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 rtl-flip" />
        {t('common.back')}
      </Link>

      <DisclaimerBanner locale={locale as 'en' | 'ar'} />

      {/* Case header */}
      <div className="card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{medCase.title}</h1>
            {medCase.notes && (
              <p className="text-sm text-gray-500 mt-1">{medCase.notes}</p>
            )}
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Link
              href={`/${locale}/upload?caseId=${caseId}`}
              className="btn-secondary text-sm"
            >
              <Plus className="w-4 h-4" />
              {t('cases.addReport')}
            </Link>
            <a
              href={`/api/pdf/${caseId}?locale=${locale}`}
              download
              className="btn-primary text-sm"
            >
              <Download className="w-4 h-4" />
              {t('cases.downloadPdf')}
            </a>
          </div>
        </div>
      </div>

      {/* Reports & Explanations */}
      {reports.length === 0 ? (
        <div className="card p-10 text-center">
          <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">{t('cases.noReports')}</p>
          <Link href={`/${locale}/upload?caseId=${caseId}`} className="btn-primary mt-4 inline-flex">
            {t('cases.addReport')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report: {
            id: string;
            file_name: string;
            status: string;
            created_at: string;
            ai_explanations?: AIExplanation[];
          }) => {
            const explanations: AIExplanation[] = report.ai_explanations ?? [];
            const explanation =
              explanations.find((e) => e.locale === locale) ?? explanations[0];

            return (
              <div key={report.id} className="card overflow-hidden">
                {/* Report header */}
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{report.file_name}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(report.created_at).toLocaleDateString(
                          locale === 'ar' ? 'ar-SA' : 'en-US',
                          { year: 'numeric', month: 'short', day: 'numeric' }
                        )}
                      </p>
                    </div>
                  </div>
                  <span className={`status-${report.status}`}>
                    {t(`upload.${report.status as 'pending' | 'processing' | 'ready' | 'failed'}`)}
                  </span>
                </div>

                {/* Explanation */}
                <div className="p-6">
                  {report.status === 'ready' && explanation ? (
                    <ExplanationCard explanation={explanation} locale={locale as 'en' | 'ar'} />
                  ) : report.status === 'processing' ? (
                    <div className="flex items-center gap-3 text-sm text-blue-600 animate-pulse-soft">
                      <div className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
                      {t('upload.processing')}
                    </div>
                  ) : report.status === 'pending' ? (
                    <div className="text-sm text-gray-400">{t('upload.uploading')}</div>
                  ) : (
                    <div className="text-sm text-red-500">{t('upload.failed')}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Follow-up Q&A */}
      {reports.length > 0 && (
        <FollowUpChat
          caseId={caseId}
          locale={locale as 'en' | 'ar'}
          initialQuestions={questions}
        />
      )}
    </div>
  );
}
