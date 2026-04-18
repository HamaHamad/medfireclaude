'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Upload, Loader2, CheckCircle, XCircle, FolderOpen } from 'lucide-react';
import { cn, ALLOWED_MIME_TYPES, MAX_FILE_SIZE, formatFileSize } from '@/lib/utils/helpers';

interface CaseOption { id: string; title: string }

interface Props {
  locale: 'en' | 'ar';
  cases: CaseOption[];
  defaultCaseId?: string;
}

type UploadStatus = 'idle' | 'uploading' | 'processing' | 'ready' | 'failed';

export default function FileUploader({ cases, defaultCaseId }: Props) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();

  const [file, setFile] = useState<File | null>(null);
  const [caseId, setCaseId] = useState(defaultCaseId ?? '');
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);

  function validateFile(f: File): string | null {
    if (!ALLOWED_MIME_TYPES.includes(f.type)) return t('upload.typeError');
    if (f.size > MAX_FILE_SIZE) return t('upload.sizeError');
    return null;
  }

  function handleFileSelect(f: File) {
    const validationError = validateFile(f);
    if (validationError) {
      setError(validationError);
      return;
    }
    setFile(f);
    setError(null);
    setStatus('idle');
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFileSelect(f);
  }

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files[0];
      if (!f) return;
      const validationError = validateFile(f);
      if (validationError) { setError(validationError); return; }
      setFile(f);
      setError(null);
      setStatus('idle');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(true);
  }

  function onDragLeave() {
    setIsDragging(false);
  }

  async function handleUpload() {
    if (!file) return;
    setStatus('uploading');
    setError(null);

    try {
      // 1. Get presigned URL
      const uploadRes = await fetch('/api/reports/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          caseId: caseId || undefined,
        }),
      });

      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadJson.error ?? t('common.error'));
      }

      const { reportId, signedUrl } = uploadJson.data;
      

      // 2. Upload directly to Supabase Storage
      const putRes = await fetch(signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error('Upload to storage failed');
      }

      // 3. Trigger AI pipeline
      setStatus('processing');
      const explainRes = await fetch(`/api/reports/${reportId}/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale }),
      });

      const explainJson = await explainRes.json();
      if (!explainRes.ok) {
        throw new Error(explainJson.error ?? 'AI processing failed');
      }

      setStatus('ready');

      // Navigate to the case or report
      const targetCaseId = caseId || explainJson.data?.caseId;
      if (targetCaseId) {
        router.push(`/${locale}/dashboard/cases/${targetCaseId}`);
      } else {
        router.push(`/${locale}/dashboard`);
      }
      router.refresh();
    } catch (err) {
      setStatus('failed');
      setError(err instanceof Error ? err.message : t('common.error'));
    }
  }

  return (
    <div className="space-y-5">
      {/* Case selector */}
      <div>
        <label htmlFor="case-select" className="label">
          {t('upload.selectCase')}
        </label>
        <div className="relative">
          <FolderOpen className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <select
            id="case-select"
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            className="input ps-9"
          >
            <option value="">{t('upload.noCase')}</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={cn(
          'relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors',
          isDragging
            ? 'border-brand-500 bg-brand-50'
            : file
            ? 'border-green-400 bg-green-50'
            : 'border-gray-300 hover:border-brand-400 hover:bg-gray-50'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_MIME_TYPES.join(',')}
          className="sr-only"
          onChange={onInputChange}
        />

        {file ? (
          <>
            <CheckCircle className="w-10 h-10 text-green-500" />
            <div>
              <p className="font-medium text-gray-900">{file.name}</p>
              <p className="text-sm text-gray-400">{formatFileSize(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFile(null); setStatus('idle'); }}
              className="text-xs text-red-500 hover:text-red-600"
            >
              {t('common.delete')}
            </button>
          </>
        ) : (
          <>
            <Upload className={cn('w-10 h-10', isDragging ? 'text-brand-500' : 'text-gray-300')} />
            <div>
              <p className="font-medium text-gray-700">
                {isDragging ? t('upload.dropzoneActive') : t('upload.dropzone')}
              </p>
              <p className="text-sm text-gray-400 mt-1">{t('upload.formats')}</p>
            </div>
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <XCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Status messages */}
      {status === 'processing' && (
        <div className="flex items-center gap-2 text-sm text-blue-600 animate-pulse-soft">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t('upload.processing')}
        </div>
      )}
      {status === 'ready' && (
        <div className="flex items-center gap-2 text-sm text-green-600">
          <CheckCircle className="w-4 h-4" />
          {t('upload.ready')}
        </div>
      )}

      {/* Upload button */}
      <button
        type="button"
        onClick={handleUpload}
        disabled={!file || status === 'uploading' || status === 'processing' || status === 'ready'}
        className="btn-primary w-full"
      >
        {status === 'uploading' || status === 'processing' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Upload className="w-4 h-4" />
        )}
        {status === 'uploading'
          ? t('upload.uploading')
          : status === 'processing'
          ? t('upload.processing')
          : t('common.upload')}
      </button>
    </div>
  );
}
