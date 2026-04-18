import { z } from 'zod';

export const FieldStatusSchema = z.enum(['normal', 'high', 'low', 'abnormal', 'unknown']);

export const FieldExplanationSchema = z.object({
  name: z.string().min(1),
  value: z.string().min(1),
  unit: z.string().nullable(),
  reference_range: z.string().nullable(),
  status: FieldStatusSchema,
  explanation: z.string().min(1),
});

export const GlossaryItemSchema = z.object({
  term: z.string().min(1),
  definition: z.string().min(1),
});

export const ExplanationOutputSchema = z.object({
  summary: z
    .string()
    .min(20, 'Summary too short')
    .max(2000, 'Summary too long'),
  fields_explained: z.array(FieldExplanationSchema).min(0),
  what_to_discuss: z.array(z.string().min(1)).min(1).max(10),
  glossary: z.array(GlossaryItemSchema).min(0).max(20),
});

export type ExplanationOutput = z.infer<typeof ExplanationOutputSchema>;

export const ExtractedFieldSchema = z.object({
  name: z.string(),
  value: z.string(),
  unit: z.string().nullable(),
  referenceRange: z.string().nullable(),
  confidence: z.number().min(0).max(1),
});

export const ExtractedDataSchema = z.object({
  reportType: z.string(),
  patientInfo: z.object({
    age: z.number().optional(),
    gender: z.string().optional(),
  }),
  fields: z.array(ExtractedFieldSchema),
  rawText: z.string(),
  confidence: z.number().min(0).max(1),
});

export type ExtractedData = z.infer<typeof ExtractedDataSchema>;
