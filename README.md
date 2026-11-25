# Marginalia

Turn a student's syllabus into detailed, exportable study notes with
Google Gemini. Students bring their own free Gemini API key — Marginalia
sells the study workflow (extraction, note generation, library, exports),
never API access.

## Features

- Email/password and Google sign-in (Supabase Auth)
- Onboarding profile: name, college, course, semester, subjects
- Upload a syllabus (PDF or DOCX, parsed in the browser) or paste text
- Gemini extracts units and topics as an editable checklist
  (rename, delete, reorder, add) with a staggered "unspool" animation
- Notes generate one topic at a time with streaming progress; depth
  (Brief / Standard / Detailed) and tone (Simple / Exam-focused) options
- Notes library grouped by subject and unit, with full-text search
- Markdown editor, single-note PDF (print stylesheet), Markdown export
- Pro: DOCX export, bulk export by unit or subject, unlimited
  generation (Razorpay checkout, server-enforced limits)
- Light and dark mode, spring micro-interactions, reduced-motion aware

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Framer Motion, shadcn/ui, Lucide icons
- Supabase (auth + Postgres with row-level security)
- `@google/genai` (Gemini), `pdfjs-dist`, `mammoth`, `docx`

## Setup

1. **Supabase**: create a project at supabase.com. Apply the two   migrations in `supabase/migrations/` (they create `profiles`,
   `subjects`, `units`, `topics`, `notes`, `usage_events` with RLS, and
   the Razorpay helper functions). For Google sign-in, enable the
   Google provider under Authentication -> Providers.
3. **Gemini model**: the default is `gemini-2.5-flash-lite`, a current
   free-tier model (`gemini-2.5-flash` is deprecated for new keys). If
   that id is unavailable for a key, the app automatically retries with
   `gemini-3.5-flash-lite`. Check
   https://ai.google.dev/gemini-api/docs/models for the current ids and
   set `GEMINI_MODEL` if needed.
4. **Env vars**: copy `.env.example` to `.env.local` and fill in the
   Supabase URL and anon key. `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`
   are optional (Pro upgrades fail gracefully without them).
5. **Run**: `npm install`, then `npm run dev`.

## How the Gemini key is handled

- The key lives only in the student's browser (localStorage).
- Each generation request sends the key in a request header to
  `/api/generate`, which calls Gemini and streams the result back.
- The key is never stored, written to the database, or logged.
- Free-tier 429 responses are retried with backoff; the UI shows a
  "slowing down to stay within free limits" state with resume.
- The app shows a notice that Google may use free-tier content to
  improve its products.

## Plan limits (server-enforced)

- Free: 10 generated topics per month, counted by
  `rpc_consume_note_quota` in the `usage_events` table — enforced in
  `/api/generate`, not in the browser.
- Pro: unlimited topics; DOCX and bulk exports unlock in the UI after
  Razorpay verifies the payment signature server-side.

## Deploy (GitHub + Vercel)

1. Push this repo to GitHub.
2. In Vercel, import the repo. Framework preset: Next.js. Add the env
   vars from `.env.example` in Project -> Settings -> Environment
   Variables.
3. In Supabase, add your Vercel domain under Authentication -> URL
   Configuration (Site URL and redirect URLs) so Google sign-in works.
4. Deploy. Every push to the main branch redeploys.

No secrets are committed: everything sensitive comes from environment
variables, and the Gemini key belongs to each student's browser.
