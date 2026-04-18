import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { runPipeline } from '@/lib/ai/pipeline';
import type { Locale } from '@/types';

interface Params { params: Promise<{ reportId: string }> }

export async function POST(req: NextRequest, { params }: Params) {
  const { reportId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  let body: { locale?: string } = {};
  try {
    body = await req.json();
  } catch { /* optional body */ }

  const locale: Locale = body.locale === 'ar' ? 'ar' : 'en';

  // Fetch report
  const { data: report, error: reportError } = await supabase
    .from('reports')
    .select('*')
    .eq('id', reportId)
    .eq('user_id', user.id)
    .single();

  if (reportError || !report) {
    return NextResponse.json({ error: 'Report not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  if (report.status === 'processing') {
    return NextResponse.json(
      { error: 'Report is already being processed', code: 'ALREADY_PROCESSING' },
      { status: 409 }
    );
  }

  // Mark as processing
  await supabase
    .from('reports')
    .update({ status: 'processing' })
    .eq('id', reportId);

  // Generate a 15-minute signed read URL for the pipeline
  const serviceClient = createServiceClient();
  const { data: signedData, error: signedError } =
    await serviceClient.storage
      .from('medical-reports')
      .createSignedUrl(report.file_path, 900);

  if (signedError || !signedData?.signedUrl) {
    await supabase.from('reports').update({ status: 'failed' }).eq('id', reportId);
    return NextResponse.json(
      { error: 'Failed to generate file access URL', code: 'STORAGE_ERROR' },
      { status: 500 }
    );
  }

  // Run the AI pipeline
  const result = await runPipeline({
    userId: user.id,
    reportId,
    caseId: report.case_id ?? undefined,
    fileUrl: signedData.signedUrl,
    fileType: report.file_type,
    locale,
  });

  if (result.quarantined) {
    await supabase
      .from('reports')
      .update({ status: 'quarantined' })
      .eq('id', reportId);
    return NextResponse.json(
      { error: 'Report was rejected by safety filter', code: 'QUARANTINED' },
      { status: 422 }
    );
  }

  const newStatus = result.success ? 'ready' : 'failed';
  await supabase.from('reports').update({ status: newStatus }).eq('id', reportId);

  if (result.explanation) {
    const { error: expError } = await supabase.from('ai_explanations').insert({
      report_id: reportId,
      locale,
      summary: result.explanation.summary,
      fields_explained: result.explanation.fieldsExplained,
      what_to_discuss: result.explanation.whatToDiscuss,
      glossary: result.explanation.glossary,
      pipeline_version: process.env.PIPELINE_VERSION ?? '1.0.0',
      human_review_needed: result.humanReviewNeeded,
    });

    if (expError) {
      console.error('[API] Failed to save explanation:', expError);
    }
  }

  return NextResponse.json({
    data: {
      reportId,
      status: newStatus,
      humanReviewNeeded: result.humanReviewNeeded,
      explanation: result.explanation,
    },
  });
}
