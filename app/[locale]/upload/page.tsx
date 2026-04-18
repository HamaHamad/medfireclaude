import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import FileUploader from '@/components/report/FileUploader';
import DisclaimerBanner from '@/components/report/DisclaimerBanner';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ caseId?: string }>;
}

export default async function UploadPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { caseId } = await searchParams;
  const t = await getTranslations();
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  // Load cases for the selector
  const { data: cases } = await supabase
    .from('cases')
    .select('id, title')
    .eq('user_id', user!.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <DisclaimerBanner locale={locale as 'en' | 'ar'} />

      <div>
        <h1 className="text-xl font-bold text-gray-900">{t('upload.title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('upload.description')}</p>
      </div>

      <div className="card p-6">
        <FileUploader
          locale={locale as 'en' | 'ar'}
          cases={cases ?? []}
          defaultCaseId={caseId}
        />
      </div>
    </div>
  );
}
