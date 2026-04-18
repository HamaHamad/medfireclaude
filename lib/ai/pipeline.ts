import type { PipelineContext, Locale } from '@/types';
import { PIPELINE_VERSION, DISCLAIMERS } from '@/lib/utils/safety';
import { runInputGuard } from './steps/01-input-guard';
import { runOcrParse } from './steps/02-ocr-parse';
import { runLlmExplain } from './steps/03-llm-explain';
import { runSafetyFilter } from './steps/04-safety-filter';
import { runOutputSchema } from './steps/05-output-schema';

const MAX_RETRIES = 2;

export interface PipelineInput {
  userId: string;
  reportId: string;
  caseId?: string;
  fileUrl: string;
  fileType: string;
  locale: Locale;
  userQuestion?: string;
}

export interface PipelineResult {
  success: boolean;
  explanation: PipelineContext['safeExplanation'] | null;
  humanReviewNeeded: boolean;
  quarantined: boolean;
  error?: string;
}

/**
 * Safe fallback explanation returned when the pipeline fails after retries
 */
function getFallbackExplanation(locale: Locale): PipelineContext['safeExplanation'] {
  const disclaimer = DISCLAIMERS[locale];
  return {
    summary:
      locale === 'ar'
        ? `${disclaimer}\n\nلم نتمكن من معالجة تقريرك في هذا الوقت. تمت الإشارة إليه للمراجعة البشرية وسيتواصل معك أحد أعضاء الفريق قريباً.`
        : `${disclaimer}\n\nWe were unable to process your report at this time. It has been flagged for human review and a team member will follow up shortly.`,
    fieldsExplained: [],
    whatToDiscuss:
      locale === 'ar'
        ? ['يرجى استشارة طبيبك مباشرةً بشأن هذا التقرير']
        : ['Please consult your doctor directly about this report'],
    glossary: [],
  };
}

/**
 * Main AI pipeline orchestrator.
 * Runs all 5 steps sequentially with retry logic on Step 3.
 */
export async function runPipeline(input: PipelineInput): Promise<PipelineResult> {
  let ctx: PipelineContext = {
    userId: input.userId,
    reportId: input.reportId,
    caseId: input.caseId,
    fileUrl: input.fileUrl,
    fileType: input.fileType,
    locale: input.locale,
    userQuestion: input.userQuestion,
    pipelineVersion: PIPELINE_VERSION,
    flags: {
      quarantined: false,
      retryCount: 0,
      humanReviewNeeded: false,
      inputRejected: false,
    },
  };

  try {
    // ── Step 1: Input guard ──────────────────────────────────────────────────
    ctx = await runInputGuard(ctx);
    if (ctx.flags.inputRejected) {
      return {
        success: false,
        explanation: null,
        humanReviewNeeded: false,
        quarantined: true,
        error: 'Input rejected by safety guard',
      };
    }

    // ── Step 2: OCR / Parse (skipped for follow-up questions) ────────────────
    if (!input.userQuestion) {
      ctx = await runOcrParse(ctx);
    }

    // ── Steps 3–5 with retry loop ────────────────────────────────────────────
    let schemaError: string | undefined;
    let valid = false;

    while (!valid && ctx.flags.retryCount <= MAX_RETRIES) {
      // Step 3: LLM explain
      ctx = await runLlmExplain(ctx, schemaError);

      // Step 4: Safety filter
      ctx = await runSafetyFilter(ctx);

      // Step 5: Schema validation
      const schemaResult = runOutputSchema(ctx);
      valid = schemaResult.valid;

      if (!valid) {
        schemaError = schemaResult.error ?? undefined;
        ctx = {
          ...ctx,
          flags: { ...ctx.flags, retryCount: ctx.flags.retryCount + 1 },
        };
        console.warn(
          `[Pipeline] Schema validation failed (attempt ${ctx.flags.retryCount}): ${schemaError}`
        );
      }
    }

    if (!valid) {
      console.error('[Pipeline] Max retries exceeded. Flagging for human review.');
      return {
        success: false,
        explanation: getFallbackExplanation(input.locale),
        humanReviewNeeded: true,
        quarantined: false,
        error: 'Schema validation failed after max retries',
      };
    }

    return {
      success: true,
      explanation: ctx.safeExplanation ?? null,
      humanReviewNeeded: ctx.flags.humanReviewNeeded,
      quarantined: ctx.flags.quarantined,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown pipeline error';
    console.error('[Pipeline] Fatal error:', message);

    return {
      success: false,
      explanation: getFallbackExplanation(input.locale),
      humanReviewNeeded: true,
      quarantined: false,
      error: message,
    };
  }
}
