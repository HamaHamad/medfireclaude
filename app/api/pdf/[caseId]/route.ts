import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { CasePDF } from '@/lib/pdf/generate';
import type { Locale, MedCase, AIExplanation } from '@/types';
import React from 'react';

interface Params { params: Promise<{ caseId: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  const locale: Locale =
    (req.nextUrl.searchParams.get('locale') as Locale) === 'ar' ? 'ar' : 'en';

  // Fetch case with all reports and explanations
  const { data: medCase, error: caseError } = await supabase
    .from('cases')
    .select(`
      *,
      reports (
        id, file_name, status,
        ai_explanations (*)
      ),
      questions (*)
    `)
    .eq('id', caseId)
    .eq('user_id', user.id)
    .single();

  if (caseError || !medCase) {
    return NextResponse.json({ error: 'Case not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  // Gather all explanations for the case
  const explanations: AIExplanation[] = [];
  const reports = (medCase.reports ?? []) as Array<{
    ai_explanations?: AIExplanation[];
  }>;

  for (const report of reports) {
    const exps = report.ai_explanations ?? [];
    // Prefer the explanation matching the requested locale
    const localeExp = exps.find((e) => e.locale === locale) ?? exps[0];
    if (localeExp) explanations.push(localeExp);
  }

  try {
    const element = React.createElement(CasePDF, {
      medCase: medCase as unknown as MedCase,
      explanations,
      locale,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any;

    const buffer = await renderToBuffer(element);
    const uint8 = new Uint8Array(buffer);
    const fileName = `medreport-${caseId.slice(0, 8)}.pdf`;

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': uint8.byteLength.toString(),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[PDF] Render error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF', code: 'PDF_ERROR' },
      { status: 500 }
    );
  }
}
