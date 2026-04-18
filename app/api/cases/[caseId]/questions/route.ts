import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { runPipeline } from '@/lib/ai/pipeline';
import type { Locale } from '@/types';

interface Params { params: Promise<{ caseId: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('case_id', caseId)
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message, code: 'DB_ERROR' }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(req: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  let body: { question?: string; locale?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const question = body.question?.trim();
  if (!question || question.length < 3 || question.length > 1000) {
    return NextResponse.json(
      { error: 'Question must be 3–1000 characters', code: 'VALIDATION_ERROR' },
      { status: 422 }
    );
  }

  const locale: Locale = body.locale === 'ar' ? 'ar' : 'en';

  // Verify case belongs to user
  const { data: medCase, error: caseError } = await supabase
    .from('cases')
    .select('id')
    .eq('id', caseId)
    .eq('user_id', user.id)
    .single();

  if (caseError || !medCase) {
    return NextResponse.json({ error: 'Case not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  // Create question record
  const { data: qRecord, error: insertError } = await supabase
    .from('questions')
    .insert({ case_id: caseId, user_id: user.id, question, status: 'pending' })
    .select()
    .single();

  if (insertError || !qRecord) {
    return NextResponse.json({ error: 'Failed to save question', code: 'DB_ERROR' }, { status: 500 });
  }

  // Run pipeline for follow-up Q&A (no file needed)
  const result = await runPipeline({
    userId: user.id,
    reportId: qRecord.id, // Use question ID as reportId for pipeline context
    caseId,
    fileUrl: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/placeholder`,
    fileType: 'text/plain',
    locale,
    userQuestion: question,
  });

  const answer = result.explanation?.summary ?? null;
  const status = result.success ? 'answered' : 'failed';

  const { data: updatedQ, error: updateError } = await supabase
    .from('questions')
    .update({ answer, status })
    .eq('id', qRecord.id)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: 'Failed to save answer', code: 'DB_ERROR' }, { status: 500 });
  }

  return NextResponse.json({ data: updatedQ }, { status: 201 });
}
