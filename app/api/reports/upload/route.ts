import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '@/lib/utils/helpers';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }

  let body: { fileName?: string; fileType?: string; fileSize?: number; caseId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const { fileName, fileType, fileSize, caseId } = body;

  if (!fileName || !fileType || !fileSize) {
    return NextResponse.json(
      { error: 'fileName, fileType, fileSize are required', code: 'VALIDATION_ERROR' },
      { status: 422 }
    );
  }

  if (!ALLOWED_MIME_TYPES.includes(fileType)) {
    return NextResponse.json(
      { error: 'File type not allowed', code: 'INVALID_FILE_TYPE' },
      { status: 422 }
    );
  }

  if (fileSize > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'File exceeds 20 MB limit', code: 'FILE_TOO_LARGE' },
      { status: 422 }
    );
  }

  // Validate caseId belongs to user if provided
  if (caseId) {
    const { data: medCase } = await supabase
      .from('cases')
      .select('id')
      .eq('id', caseId)
      .eq('user_id', user.id)
      .single();

    if (!medCase) {
      return NextResponse.json({ error: 'Case not found', code: 'NOT_FOUND' }, { status: 404 });
    }
  }

  const reportId = uuidv4();
  const ext = fileName.split('.').pop() ?? 'bin';
  const filePath = `${user.id}/${reportId}.${ext}`;

  // Use service client to create signed upload URL
  const serviceClient = createServiceClient();
  const { data: uploadData, error: uploadError } =
    await serviceClient.storage
      .from('medical-reports')
      .createSignedUploadUrl(filePath, { upsert: false });

  if (uploadError || !uploadData) {
    return NextResponse.json(
      { error: 'Failed to create upload URL', code: 'STORAGE_ERROR' },
      { status: 500 }
    );
  }

  // Create report record in DB
  const { data: report, error: dbError } = await supabase
    .from('reports')
    .insert({
      id: reportId,
      user_id: user.id,
      case_id: caseId ?? null,
      file_name: fileName,
      file_path: filePath,
      file_type: fileType,
      file_size: fileSize,
      status: 'pending',
    })
    .select()
    .single();

  if (dbError || !report) {
    return NextResponse.json(
      { error: 'Failed to create report record', code: 'DB_ERROR' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    data: {
      reportId,
      signedUrl: uploadData.signedUrl,
      token: uploadData.token,
      filePath,
    },
  });
}
