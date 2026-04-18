import { createClient } from '@/lib/supabase/server';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { Plus, FileText, FolderOpen, Clock } from 'lucide-react';
import DisclaimerBanner from '@/components/report/DisclaimerBanner';

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function DashboardPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations();
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  const { data: cases } = await supabase
    .from('cases')
    .select('*, reports(id, status)')
    .eq('user_id', user!.id)
    .order('created_at', { ascending: false })
    .limit(10);

  const totalReports = cases?.reduce((acc, c) => acc + (c.reports?.length ?? 0), 0) ?? 0;
  const processingReports =
    cases?.reduce(
      (acc, c) =>
        acc + (c.reports?.filter((r: { status: string }) => r.status === 'processing').length ?? 0),
      0
    ) ?? 0;

  return (
    <div className="space-y-6">
      <DisclaimerBanner locale={locale as 'en' | 'ar'} />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5 flex items-center gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center">
            <FolderOpen className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{cases?.length ?? 0}</p>
            <p className="text-sm text-gray-500">{t('dashboard.totalCases')}</p>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center">
            <FileText className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{totalReports}</p>
            <p className="text-sm text-gray-500">{t('dashboard.totalReports')}</p>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Clock className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{processingReports}</p>
            <p className="text-sm text-gray-500">{t('dashboard.pendingReports')}</p>
          </div>
        </div>
      </div>

      {/* Header row */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">{t('dashboard.recentCases')}</h2>
        <div className="flex gap-2">
          <Link href={`/${locale}/upload`} className="btn-secondary text-sm">
            <Plus className="w-4 h-4" />
            {t('upload.title')}
          </Link>
          <Link href={`/${locale}/dashboard/cases/new`} className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            {t('cases.new')}
          </Link>
        </div>
      </div>

      {/* Cases list */}
      {!cases || cases.length === 0 ? (
        <div className="card p-12 text-center">
          <FolderOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">{t('dashboard.noCases')}</p>
          <p className="text-sm text-gray-400 mt-1">{t('dashboard.noCasesDesc')}</p>
          <Link href={`/${locale}/upload`} className="btn-primary mt-4 inline-flex">
            {t('upload.title')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cases.map((c) => {
            const reportCount = c.reports?.length ?? 0;
            const hasProcessing = c.reports?.some(
              (r: { status: string }) => r.status === 'processing'
            );
            return (
              <Link
                key={c.id}
                href={`/${locale}/dashboard/cases/${c.id}`}
                className="card p-5 hover:shadow-md transition-shadow block"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
                    <FolderOpen className="w-5 h-5 text-brand-600" />
                  </div>
                  {hasProcessing ? (
                    <span className="status-processing animate-pulse-soft">
                      {t('dashboard.pendingReports')}
                    </span>
                  ) : (
                    <span className="status-ready">{t('cases.active')}</span>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 truncate">{c.title}</h3>
                {c.notes && (
                  <p className="text-sm text-gray-400 mt-1 truncate">{c.notes}</p>
                )}
                <p className="text-xs text-gray-400 mt-3">
                  {reportCount} {t('cases.reports').toLowerCase()}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
