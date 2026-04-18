// ─── Core Domain Types ────────────────────────────────────────────────────────

export type Locale = 'en' | 'ar';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

export interface MedCase {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  reports?: Report[];
  questions?: Question[];
}

export interface Report {
  id: string;
  case_id: string | null;
  user_id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  status: 'pending' | 'processing' | 'ready' | 'failed' | 'quarantined';
  created_at: string;
  ai_explanations?: AIExplanation[];
}

export interface AIExplanation {
  id: string;
  report_id: string;
  locale: Locale;
  summary: string;
  fields_explained: FieldExplanation[];
  what_to_discuss: string[];
  glossary: GlossaryItem[];
  pipeline_version: string;
  human_review_needed: boolean;
  created_at: string;
}

export interface FieldExplanation {
  name: string;
  value: string;
  unit: string | null;
  reference_range: string | null;
  status: 'normal' | 'high' | 'low' | 'abnormal' | 'unknown';
  explanation: string;
}

export interface GlossaryItem {
  term: string;
  definition: string;
}

export interface Question {
  id: string;
  case_id: string;
  user_id: string;
  question: string;
  answer: string | null;
  status: 'pending' | 'answered' | 'failed';
  created_at: string;
}

// ─── AI Pipeline Types ────────────────────────────────────────────────────────

export interface PipelineContext {
  userId: string;
  caseId?: string;
  reportId: string;
  fileUrl: string;
  fileType: string;
  locale: Locale;
  userQuestion?: string;
  extractedData?: ExtractedReportData;
  rawExplanation?: RawExplanation;
  safeExplanation?: SafeExplanation;
  pipelineVersion: string;
  flags: {
    quarantined: boolean;
    retryCount: number;
    humanReviewNeeded: boolean;
    inputRejected: boolean;
  };
}

export interface ExtractedReportData {
  reportType: string;
  patientInfo: {
    age?: number;
    gender?: string;
  };
  fields: ExtractedField[];
  rawText: string;
  confidence: number;
}

export interface ExtractedField {
  name: string;
  value: string;
  unit: string | null;
  referenceRange: string | null;
  confidence: number;
}

export interface RawExplanation {
  summary: string;
  fieldsExplained: FieldExplanation[];
  whatToDiscuss: string[];
  glossary: GlossaryItem[];
}

export type SafeExplanation = RawExplanation;

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  data: T;
  error: null;
}

export interface ApiError {
  data: null;
  error: { message: string; code: string };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ─── WhatsApp Types ───────────────────────────────────────────────────────────

export interface WhatsAppMessage {
  object: string;
  entry: WhatsAppEntry[];
}

export interface WhatsAppEntry {
  id: string;
  changes: WhatsAppChange[];
}

export interface WhatsAppChange {
  value: {
    messaging_product: string;
    metadata: { phone_number_id: string };
    contacts?: Array<{ profile: { name: string }; wa_id: string }>;
    messages?: Array<{
      id: string;
      from: string;
      text?: { body: string };
      type: string;
      timestamp: string;
    }>;
  };
  field: string;
}
