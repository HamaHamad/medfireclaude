import type { PipelineContext } from '@/types';
import {
  findDiagnosticLanguage,
  sanitizeDiagnosticLanguage,
  DISCLAIMERS,
} from '@/lib/utils/safety';

/**
 * Step 4 — Safety Filter
 * Post-processes the LLM output to remove any diagnostic language
 * and inject the mandatory medical disclaimer.
 */
export async function runSafetyFilter(ctx: PipelineContext): Promise<PipelineContext> {
  if (!ctx.rawExplanation) {
    throw new Error('SAFETY_FILTER_NO_INPUT');
  }

  const { rawExplanation, locale, flags } = ctx;
  let humanReviewNeeded = flags.humanReviewNeeded;

  // ── Check summary ──────────────────────────────────────────────────────────
  const summaryViolation = findDiagnosticLanguage(rawExplanation.summary);
  if (summaryViolation) {
    console.warn(`[Pipeline] Diagnostic language in summary: "${summaryViolation}"`);
    humanReviewNeeded = true;
  }

  // ── Check field explanations ───────────────────────────────────────────────
  let violationFound = false;
  for (const field of rawExplanation.fieldsExplained) {
    const violation = findDiagnosticLanguage(field.explanation);
    if (violation) {
      console.warn(`[Pipeline] Diagnostic language in field "${field.name}": "${violation}"`);
      violationFound = true;
      humanReviewNeeded = true;
    }
  }

  // ── Sanitize if violations found ───────────────────────────────────────────
  let safeSummary = rawExplanation.summary;
  let safeFields = rawExplanation.fieldsExplained;

  if (summaryViolation || violationFound) {
    safeSummary = sanitizeDiagnosticLanguage(rawExplanation.summary, locale);
    safeFields = rawExplanation.fieldsExplained.map((field) => ({
      ...field,
      explanation: sanitizeDiagnosticLanguage(field.explanation, locale),
    }));
  }

  // ── Prepend disclaimer to summary ─────────────────────────────────────────
  const disclaimer = DISCLAIMERS[locale];
  const summaryWithDisclaimer = `${disclaimer}\n\n${safeSummary}`;

  // ── Check what_to_discuss list ────────────────────────────────────────────
  const safeWhatToDiscuss = rawExplanation.whatToDiscuss.filter((item) => {
    const violation = findDiagnosticLanguage(item);
    if (violation) {
      humanReviewNeeded = true;
      return false; // Remove the offending item
    }
    return true;
  });

  // Always ensure at least one "discuss with your doctor" item
  if (safeWhatToDiscuss.length === 0) {
    safeWhatToDiscuss.push(
      locale === 'ar'
        ? 'ناقش هذه النتائج مع طبيبك'
        : 'Discuss these results with your doctor'
    );
  }

  return {
    ...ctx,
    safeExplanation: {
      summary: summaryWithDisclaimer,
      fieldsExplained: safeFields,
      whatToDiscuss: safeWhatToDiscuss,
      glossary: rawExplanation.glossary,
    },
    flags: {
      ...ctx.flags,
      humanReviewNeeded,
    },
  };
}
