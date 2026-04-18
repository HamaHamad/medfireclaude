import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ code?: string; error?: string }>;
}

export default async function AuthCallbackPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { code, error } = await searchParams;

  if (error) {
    redirect(`/${locale}/auth/login?error=${encodeURIComponent(error)}`);
  }

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  redirect(`/${locale}/dashboard`);
}
