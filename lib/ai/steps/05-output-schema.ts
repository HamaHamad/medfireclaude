import type { PipelineContext } from '@/types';
import { ExplanationOutputSchema } from '@/lib/ai/schemas/report-output';

/**
 * Step 5 — Output Schema Enforcement
 * Final Zod validation of the safe explanation.
 * Returns either a validation error string (for retry) or null (success).
 */
export function runOutputSchema(ctx: PipelineContext): {
  valid: boolean;
  error: string | null;
} {
  if (!ctx.safeExplanation) {
    return { valid: false, error: 'No safe explanation produced' };
  }

  const result = ExplanationOutputSchema.safeParse({
    summary: ctx.safeExplanation.summary,
    fields_explained: ctx.safeExplanation.fieldsExplained,
    what_to_discuss: ctx.safeExplanation.whatToDiscuss,
    glossary: ctx.safeExplanation.glossary,
  });

  if (!result.success) {
    const errorMessage = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    return { valid: false, error: errorMessage };
  }

  return { valid: true, error: null };
}
