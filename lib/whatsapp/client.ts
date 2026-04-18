import crypto from 'crypto';

const BASE_URL = 'https://graph.facebook.com/v19.0';

export interface TextMessage {
  to: string;
  body: string;
}

/**
 * Send a text message via WhatsApp Business API (Meta Cloud)
 */
export async function sendWhatsAppMessage({ to, body }: TextMessage): Promise<boolean> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    console.error('[WhatsApp] Missing credentials');
    return false;
  }

  try {
    const response = await fetch(`${BASE_URL}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { preview_url: false, body },
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      console.error('[WhatsApp] Send failed:', err);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[WhatsApp] Network error:', error);
    return false;
  }
}

/**
 * Verify the HMAC-SHA256 signature of an incoming WhatsApp webhook request
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  if (!signatureHeader) return false;

  const secret = process.env.WHATSAPP_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[WhatsApp] WHATSAPP_WEBHOOK_SECRET not set');
    return false;
  }

  const expected = `sha256=${crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')}`;

  // Timing-safe comparison
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'utf8'),
      Buffer.from(signatureHeader, 'utf8')
    );
  } catch {
    return false;
  }
}

/**
 * Detect the language of a WhatsApp message (simple heuristic)
 */
export function detectMessageLocale(text: string): 'ar' | 'en' {
  // Arabic Unicode range: \u0600-\u06FF
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const totalChars = text.replace(/\s/g, '').length;
  return totalChars > 0 && arabicChars / totalChars > 0.3 ? 'ar' : 'en';
}
