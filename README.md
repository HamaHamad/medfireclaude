# MedReport — Medical Information Platform

A production-grade Next.js application that helps users understand their medical reports safely, with Arabic/English support, AI-powered explanations, and PDF export.

## ⚠️ Important Disclaimer

This platform provides **informational content only**. It does not provide medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Auth & DB | Supabase (Auth, PostgreSQL, Storage, Realtime) |
| AI | OpenAI GPT-4o (Vision + structured output) |
| Deployment | Vercel |
| Styling | Tailwind CSS |
| PDF | @react-pdf/renderer |
| i18n | next-intl (AR/EN with RTL) |
| Messaging | WhatsApp Business API (Meta Cloud) |

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/your-org/medreport.git
cd medreport
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Fill in all required variables in `.env.local`:

- **Supabase**: Create a project at [supabase.com](https://supabase.com), copy the URL and keys
- **OpenAI**: Get your API key from [platform.openai.com](https://platform.openai.com)
- **WhatsApp** (optional): Set up a Meta Cloud API app at [developers.facebook.com](https://developers.facebook.com)

### 3. Set up the database

In your Supabase project → SQL Editor, run the migration:

```bash
# Via Supabase CLI (recommended)
npx supabase db push

# Or paste the contents of supabase/migrations/001_initial.sql
# directly into the Supabase SQL editor
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Deployment to Vercel

### One-click deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

### Manual deploy

1. Push your repository to GitHub
2. Import the repo in [vercel.com/new](https://vercel.com/new)
3. Add all environment variables from `.env.example` in Vercel's dashboard
4. Deploy — Vercel auto-detects Next.js

### Required Vercel environment variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
OPENAI_API_KEY
WHATSAPP_PHONE_NUMBER_ID        (optional)
WHATSAPP_ACCESS_TOKEN           (optional)
WHATSAPP_WEBHOOK_VERIFY_TOKEN   (optional)
WHATSAPP_WEBHOOK_SECRET         (optional)
NEXT_PUBLIC_APP_URL             (set to your Vercel deployment URL)
PIPELINE_VERSION                (e.g. 1.0.0)
```

---

## WhatsApp Webhook Setup (optional)

1. In [Meta for Developers](https://developers.facebook.com), create a WhatsApp Business app
2. Set the webhook URL to `https://your-domain.vercel.app/api/webhooks/whatsapp`
3. Set the verify token to match `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
4. Subscribe to the `messages` webhook field

---

## Project Structure

```
app/
  [locale]/           # AR/EN routing
    auth/             # Login, signup, callback
    dashboard/        # Main app pages
    upload/           # Report upload
  api/                # API route handlers
lib/
  ai/                 # 5-step safety pipeline
  supabase/           # Server/client helpers
  pdf/                # PDF generator
  whatsapp/           # Meta Cloud API wrapper
  utils/              # Safety constants, helpers
components/           # React components
messages/             # i18n translations (en.json, ar.json)
supabase/migrations/  # SQL schema
types/                # TypeScript types
```

---

## AI Pipeline

The platform uses a 5-step sequential pipeline for safety:

1. **Input guard** — Blocks prompt injection, PII, oversized inputs
2. **OCR/Parse** — GPT-4o Vision extracts structured data from the report
3. **LLM Explain** — GPT-4o generates a plain-language explanation (no diagnosis)
4. **Safety filter** — Strips any diagnostic language, injects disclaimers
5. **Schema enforcement** — Zod validates output; retries up to 2× on failure

---

## Security

- Row Level Security (RLS) on every Supabase table
- Short-lived signed URLs for file access (15 min)
- HMAC verification on WhatsApp webhooks
- JWT validation on every API route
- Content Security Policy headers via Vercel Edge
- Medical safety deny-list checked on all AI outputs

---

## License

MIT
