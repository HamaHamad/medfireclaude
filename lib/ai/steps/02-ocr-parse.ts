import OpenAI from 'openai';

import type { PipelineContext } from '@/types';
import { ExtractedDataSchema } from '@/lib/ai/schemas/report-output';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? 'placeholder' });
}

const OCR_SYSTEM_PROMPT = `You are a medical document parser. Your ONLY task is to extract structured data from medical reports.
Return ONLY a JSON object — no prose, no markdown.

Rules:
- Extract every test name, value, unit, and reference range you find.
- Do NOT interpret, diagnose, or comment on values.
- Set confidence to 0.0–1.0 for each field based on legibility.
- If a field is illegible, include it with low confidence.
- Strip all patient names, IDs, and birthdates from patientInfo.
- reportType should be a short label like "Complete Blood Count", "Lipid Panel", "Thyroid Function", etc.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reportType: { type: 'string' },
    patientInfo: {
      type: 'object',
      properties: {
        age: { type: 'number' },
        gender: { type: 'string' },
      },
    },
    fields: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          value: { type: 'string' },
          unit: { type: ['string', 'null'] },
          referenceRange: { type: ['string', 'null'] },
          confidence: { type: 'number' },
        },
        required: ['name', 'value', 'unit', 'referenceRange', 'confidence'],
      },
    },
    rawText: { type: 'string' },
    confidence: { type: 'number' },
  },
  required: ['reportType', 'patientInfo', 'fields', 'rawText', 'confidence'],
};

/**
 * Step 2 — OCR / Parse
 * Uses GPT-4o vision to extract structured data from the uploaded file.
 */
export async function runOcrParse(ctx: PipelineContext): Promise<PipelineContext> {
  // For follow-up questions we already have extracted data
  if (ctx.extractedData) return ctx;

  try {
    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 2000,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'extracted_report',
          strict: true,
          schema: RESPONSE_SCHEMA as Record<string, unknown>,
        },
      },
      messages: [
        {
          role: 'system',
          content: OCR_SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: ctx.fileUrl, detail: 'high' },
            },
            {
              type: 'text',
              text: 'Extract all medical data from this report as structured JSON.',
            },
          ],
        },
      ],
    });

    const raw = response.choices[0]?.message?.content ?? '{}';
    const parsed = ExtractedDataSchema.parse(JSON.parse(raw));

    return { ...ctx, extractedData: parsed };
  } catch (error) {
    console.error('[Pipeline] OCR/Parse failed:', error);
    throw new Error('OCR_PARSE_FAILED');
  }
}
