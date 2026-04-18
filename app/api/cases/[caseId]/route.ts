import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

interface Params { params: Promise<{ caseId: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('cases')
    .select(`
      *,
      reports (
        id, file_name, file_type, file_size, status, created_at,
        ai_explanations (id, locale, summary, fields_explained, what_to_discuss, glossary, human_review_needed, created_at)
      ),
      questions (id, question, answer, status, created_at)
    `)
    .eq('id', caseId)
    .eq('user_id', user.id)
    .single();

  if (error) {
    return NextResponse.json({ error: 'Case not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  let body: { title?: string; notes?: string; status?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (body.title) updates.title = body.title.trim();
  if (body.notes !== undefined) updates.notes = body.notes.trim() || null;
  if (body.status && ['active', 'archived'].includes(body.status)) {
    updates.status = body.status;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('cases')
    .update(updates)
    .eq('id', caseId)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message, code: 'DB_ERROR' }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  const { error } = await supabase
    .from('cases')
    .delete()
    .eq('id', caseId)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message, code: 'DB_ERROR' }, { status: 500 });
  }

  return NextResponse.json({ data: { deleted: true } });
}
