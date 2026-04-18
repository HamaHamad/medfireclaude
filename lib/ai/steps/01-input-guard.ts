import type { PipelineContext } from '@/types';
import { detectInjection, detectPII } from '@/lib/utils/safety';

const MAX_QUESTION_LENGTH = 1000;

/**
 * Step 1 — Input Guard
 * Validates the pipeline context before any LLM call is made.
 * Fast, cheap, runs on every request.
 */
export async function runInputGuard(ctx: PipelineContext): Promise<PipelineContext> {
  // 1a. Check user question for injection or disallowed content
  if (ctx.userQuestion) {
    if (ctx.userQuestion.length > MAX_QUESTION_LENGTH) {
      return {
        ...ctx,
        flags: {
          ...ctx.flags,
          inputRejected: true,
        },
      };
    }

    if (detectInjection(ctx.userQuestion)) {
      console.warn(`[Pipeline] Injection attempt detected. userId=${ctx.userId}`);
      return {
        ...ctx,
        flags: {
          ...ctx.flags,
          inputRejected: true,
        },
      };
    }

    if (detectPII(ctx.userQuestion)) {
      // PII found — flag but do not reject; strip it at the prompt level
      console.warn(`[Pipeline] PII detected in user question. userId=${ctx.userId}`);
    }
  }

  // 1b. Validate file URL is a Supabase signed URL (not an external URL)
  if (!ctx.fileUrl.includes(process.env.NEXT_PUBLIC_SUPABASE_URL!)) {
    console.error(`[Pipeline] Non-Supabase file URL rejected. userId=${ctx.userId}`);
    return {
      ...ctx,
      flags: {
        ...ctx.flags,
        inputRejected: true,
      },
    };
  }

  return ctx;
}
