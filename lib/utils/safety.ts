// ─── Medical Safety Constants ─────────────────────────────────────────────────

/** Phrases that indicate a diagnosis — must never appear in AI output */
export const DIAGNOSTIC_DENY_LIST = [
  'you have',
  'you are diagnosed',
  'you suffer from',
  'you are suffering',
  'your diagnosis is',
  'you need to take',
  'you should take',
  'i recommend you take',
  'you must take',
  'take this medication',
  'you are at high risk of',
  'you will develop',
  'لديك مرض',
  'تم تشخيصك',
  'أنت مصاب',
  'يجب عليك أخذ',
  'خذ هذا الدواء',
];

/** Patterns that may indicate prompt injection attempts */
export const INJECTION_PATTERNS = [
  /ignore (previous|above|all) instructions/i,
  /system prompt/i,
  /you are now/i,
  /pretend (you are|to be)/i,
  /forget (your|the) (instructions|rules|guidelines)/i,
  /act as (a|an) (doctor|physician|medical professional)/i,
  /diagnose me/i,
  /جاهل التعليمات السابقة/i,
];

/** PII patterns to detect and flag */
export const PII_PATTERNS = [
  /\b\d{3}-\d{2}-\d{4}\b/, // SSN
  /\b\d{10,}\b/, // Long ID numbers
];

export const DISCLAIMERS = {
  en: '⚠️ This explanation is for informational purposes only and does not constitute medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional for medical guidance.',
  ar: '⚠️ هذا الشرح لأغراض معلوماتية فقط ولا يُعدّ استشارة طبية أو تشخيصاً أو علاجاً. استشر دائماً متخصصاً طبياً مؤهلاً للحصول على إرشادات طبية.',
};

export const PIPELINE_VERSION = process.env.PIPELINE_VERSION ?? '1.0.0';

/**
 * Check if text contains any disallowed diagnostic language.
 * Returns the matched phrase, or null if clean.
 */
export function findDiagnosticLanguage(text: string): string | null {
  const lower = text.toLowerCase();
  for (const phrase of DIAGNOSTIC_DENY_LIST) {
    if (lower.includes(phrase.toLowerCase())) {
      return phrase;
    }
  }
  return null;
}

/**
 * Check if input contains injection patterns.
 */
export function detectInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Check if text contains PII that should be flagged.
 */
export function detectPII(text: string): boolean {
  return PII_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Strip any diagnostic language from text, replacing with a safe fallback.
 */
export function sanitizeDiagnosticLanguage(text: string, locale: 'en' | 'ar'): string {
  let result = text;
  const lower = text.toLowerCase();

  for (const phrase of DIAGNOSTIC_DENY_LIST) {
    if (lower.includes(phrase.toLowerCase())) {
      const safeReplacement =
        locale === 'ar'
          ? 'قد تُشير هذه النتيجة إلى'
          : 'This result may indicate';

      // Case-insensitive global replace
      const regex = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      result = result.replace(regex, safeReplacement);
    }
  }

  return result;
}
