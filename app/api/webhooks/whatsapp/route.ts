import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhookSignature, sendWhatsAppMessage, detectMessageLocale } from '@/lib/whatsapp/client';
import { runPipeline } from '@/lib/ai/pipeline';
import type { WhatsAppMessage } from '@/types';

// ── GET: Webhook verification (Meta challenge) ────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (
    mode === 'subscribe' &&
    token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
  ) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse('Forbidden', { status: 403 });
}

// ── POST: Receive messages ────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-hub-signature-256');

  if (!verifyWebhookSignature(rawBody, signature)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  let body: WhatsAppMessage;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return new NextResponse('Bad Request', { status: 400 });
  }

  // Process messages asynchronously — respond 200 immediately to Meta
  void processMessages(body);

  return new NextResponse('OK', { status: 200 });
}

async function processMessages(body: WhatsAppMessage) {
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const messages = change.value?.messages ?? [];

      for (const message of messages) {
        const from = message.from;

        if (message.type !== 'text' || !message.text?.body) {
          await sendWhatsAppMessage({
            to: from,
            body: 'I can only process text messages here. Please visit the app to upload reports.',
          });
          continue;
        }

        const text = message.text.body;
        const locale = detectMessageLocale(text);

        // Run the pipeline in Q&A mode (no file)
        try {
          const result = await runPipeline({
            userId: `wa_${from}`, // WhatsApp users are not auth users
            reportId: `wa_msg_${message.id}`,
            fileUrl: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/placeholder`,
            fileType: 'text/plain',
            locale,
            userQuestion: text,
          });

          const answer =
            result.explanation?.summary ??
            (locale === 'ar'
              ? 'أعتذر، لم أتمكن من معالجة سؤالك. يرجى زيارة التطبيق للمساعدة.'
              : 'I\'m sorry, I couldn\'t process your question. Please visit the app for assistance.');

          await sendWhatsAppMessage({ to: from, body: answer });
        } catch (error) {
          console.error('[WhatsApp] Pipeline error:', error);
          const fallback =
            locale === 'ar'
              ? 'حدث خطأ. يرجى المحاولة مجدداً أو زيارة التطبيق.'
              : 'An error occurred. Please try again or visit the app.';
          await sendWhatsAppMessage({ to: from, body: fallback });
        }
      }
    }
  }
}
