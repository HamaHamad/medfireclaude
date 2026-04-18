import OpenAI from 'openai';
import type { PipelineContext } from '@/types';
import { ExplanationOutputSchema } from '@/lib/ai/schemas/report-output';
import {
  EXPLAIN_SYSTEM_PROMPT_EN,
  EXPLAIN_SYSTEM_PROMPT_AR,
  FOLLOWUP_SYSTEM_PROMPT_EN,
  FOLLOWUP_SYSTEM_PROMPT_AR,
} from '@/lib/ai/prompts/explain';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? 'placeholder' });
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    fields_explained: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          value: { type: 'string' },
          unit: { type: ['string', 'null'] },
          reference_range: { type: ['string', 'null'] },
          status: {
            type: 'string',
            enum: ['normal', 'high', 'low', 'abnormal', 'unknown'],
          },
          explanation: { type: 'string' },
        },
        required: ['name', 'value', 'unit', 'reference_range', 'status', 'explanation'],
        additionalProperties: false,
      },
    },
    what_to_discuss: { type: 'array', items: { type: 'string' } },
    glossary: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          definition: { type: 'string' },
        },
        required: ['term', 'definition'],
        additionalProperties: false,
      },
    },
  },
  required: ['summary', 'fields_explained', 'what_to_discuss', 'glossary'],
  additionalProperties: false,
};

function buildUserMessage(ctx: PipelineContext): string {
  if (ctx.userQuestion && !ctx.extractedData) {
    return `Patient question: ${ctx.userQuestion}`;
  }

  const data = ctx.extractedData;
  const parts: string[] = [];

  if (data) {
    parts.push(`Report Type: ${data.reportType}`);
    if (data.patientInfo?.age) parts.push(`Patient Age: ${data.patientInfo.age}`);
    if (data.patientInfo?.gender) parts.push(`Patient Gender: ${data.patientInfo.gender}`);
    parts.push('\nExtracted Fields:');
    data.fields.forEach((f) => {
      parts.push(
        `- ${f.name}: ${f.value}${f.unit ? ` ${f.unit}` : ''}${
          f.referenceRange ? ` (Reference: ${f.referenceRange})` : ''
        }`
      );
    });
  }

  if (ctx.userQuestion) {
    parts.push(`\nPatient follow-up question: ${ctx.userQuestion}`);
  }

  return parts.join('\n');
}

function getSystemPrompt(ctx: PipelineContext): string {
  const isFollowUp = !!ctx.userQuestion;
  if (isFollowUp) {
    return ctx.locale === 'ar' ? FOLLOWUP_SYSTEM_PROMPT_AR : FOLLOWUP_SYSTEM_PROMPT_EN;
  }
  return ctx.locale === 'ar' ? EXPLAIN_SYSTEM_PROMPT_AR : EXPLAIN_SYSTEM_PROMPT_EN;
}

/**
 * Step 3 — LLM Explain
 * Calls GPT-4o with structured output to generate a safe plain-language explanation.
 */
export async function runLlmExplain(
  ctx: PipelineContext,
  schemaValidationError?: string
): Promise<PipelineContext> {
  const systemPrompt = getSystemPrompt(ctx);
  let userMessage = buildUserMessage(ctx);

  if (schemaValidationError) {
    userMessage += `\n\nYOUR PREVIOUS RESPONSE FAILED SCHEMA VALIDATION: ${schemaValidationError}. Please fix and return valid JSON.`;
  }

  try {
    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 3000,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'explanation_output',
          strict: true,
          schema: RESPONSE_SCHEMA as Record<string, unknown>,
        },
      },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    });

    const raw = response.choices[0]?.message?.content ?? '{}';
    const parsed = ExplanationOutputSchema.parse(JSON.parse(raw));

    return {
      ...ctx,
      rawExplanation: {
        summary: parsed.summary,
        fieldsExplained: parsed.fields_explained,
        whatToDiscuss: parsed.what_to_discuss,
        glossary: parsed.glossary,
      },
    };
  } catch (error) {
    console.error('[Pipeline] LLM explain failed:', error);
    throw new Error('LLM_EXPLAIN_FAILED');
  }
}
