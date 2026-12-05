# Audit — Marginalia (Phase 0)

Date: 2025-12-05 · Scope: full codebase read; runtime baseline = `npm run build` (passes, warnings below).

## Architecture

- **Stack**: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + framer-motion.
- **Data**: Supabase (Postgres + Auth + RLS). Tables: `profiles`, `subjects`, `units`, `topics`, `notes`, `usage_events`. All RLS-enabled, user-scoped by `auth.uid()`.
- **AI**: BYOK Gemini. Key lives in browser localStorage, sent per-request via `x-gemini-key`. Server routes: `/api/generate` (streaming notes/extraction/verification), `/api/test-key` (key validation), `/api/razorpay` (payments).
- **Flow**: upload syllabus (PDF/DOCX/paste) → AI extracts units/topics → user edits → queue-generates one note per topic (streaming) → notes library grouped subject → unit → topic order.
- **Theme**: `data-theme` family (ink/sage) × `.dark` mode, persisted in localStorage, no-flash boot script.

## Feature inventory

| Feature | State |
|---|---|
| Auth (email + Google, Supabase) | Working |
| Onboarding profile | Working |
| Syllabus upload PDF/DOCX/paste | Working (PDF worker was fixed earlier: copied to `public/`) |
| AI topic extraction (JSON schema) | Working |
| Queued note generation w/ streaming | Working, with P1 quota/truncation bugs (below) |
| Library w/ grouping + newest-first subjects | Working |
| Note view/edit/delete | Working |
| Exports: PDF (print), Markdown, DOCX (single + Pro bulk w/ format menu) | Working |
| Razorpay Pro checkout | Working (see P2 below) |
| Themes (Ink/Sage × light/dark) | Working |
| Autosave indicator on note edit | Partial — explicit save only, no unsaved-changes guard |

## Bug list

### P1 — broken feature / meaningful user harm

1. **Quota burned on failed generation.** `rpc_consume_note_quota` runs *before* the Gemini call. If the stream then fails (network, 503, all models unavailable), the user loses one of 10 free notes with nothing saved. Root cause: no refund path. Fix: refund on failure (new RPC) + reorder verification.
2. **Truncated streams saved as complete notes.** When the stream dies mid-note, an `[[error:...]]` marker is stripped in the client and any ≥40-char partial is inserted into `notes` with `done=true`. Users get silently half-finished notes. Fix: require clean stream completion (no error marker) before saving; mark partials distinctly and don't set `done`.

### P2 — annoyance

3. **Inconsistent model defaults.** `/api/generate` defaults `GEMINI_MODEL` to `gemini-3.5-flash-lite`; `/api/test-key` defaults to `gemini-2.5-flash-lite`. "Test key" can pass while generation fails. Fix: single shared default.
4. **`/api/test-key` is unauthenticated and unmetered.** Anyone can POST arbitrary keys repeatedly; usable as a rate-limit amplifier / key prober. Fix: per-IP rate limit.
5. **No cancel / timeout on generation.** A hung stream blocks the queue; the 429 backoff (20–60s) has no visible countdown or cancel.
6. **Razorpay order creation is auth-bound but `verify` trusts client-sent `orderId`/`paymentId`/`signature`** — verified signature only proves a real Razorpay payment, not that it belongs to *this* user/order intent. Mitigated by order id stored on profile; flagged for Phase 1 hardening (bind order to user server-side at creation).

### P3 — cosmetic

7. `.gitignore`d build warnings: `Failed to find font override values` (next/font, benign), outdated `caniuse-lite`.
8. `getSupabase()` recreated per call in some paths (minor churn, not a leak).

## Security / performance / a11y / tech-debt

- **Security**: RLS enabled everywhere; generation route validates user session + key length; service-role key only used server-side. Gaps: test-key rate limit (P2 #4), Razorpay order binding (P2 #6), no CSP headers.
- **Performance**: heavy libs already lazy (`pdfjs-dist`, `mammoth`, `docx` import-on-use). Streaming generation keeps memory bounded. No virtualization in library, fine at current scale.
- **A11y**: focus-visible rings, aria-labels on icon buttons, `prefers-reduced-motion` honored globally. Gaps: some color-contrast in muted text on accent washes; toasts lack `aria-live` config beyond sonner defaults.
- **Tech-debt**: no tests at all (baseline), no CI, no error monitoring, no health endpoint. `supabase/public/` duplicates a static asset that belongs in `public/`.

## Missing pieces for "fully fledged"

- Diagrams/visuals in notes (Mermaid, charts, canvas) — Phase 3.
- Tests, CI, monitoring, health checks — Phases 4–5.
- Autosave w/ indicator; unsaved-changes guard.
- Full-text search beyond substring match (Postgres `tsvector` recommended later).

## Baseline tooling

- `npm run build`: **passes** (Type-check clean; font-override + browserslist warnings).
- Lint: skipped during build (`ignoreDuringBuilds: true`).
- Tests: none exist.

## Milestone plan (ordered)

1. **M1 (Phase 1)** — Fix P1s: quota refund RPC + route reorder; truncated-stream guard. Fix P2s: unified model default, test-key rate limit, Razorpay order binding.
2. **M2 (Phase 3 core)** — Mermaid diagram blocks in notes (lazy-loaded, dark-mode aware, error feedback) + note content sanitization pass.
3. **M3 (Phase 4)** — Vitest unit/regression tests for all fixes + markdown pipeline.
4. **M4 (Phase 5)** — Health endpoint, staging deploy config, CHANGELOG/TESTING/README docs.
5. **Deferred (recorded in DECISIONS.md)** — full block-editor rewrite (TipTap/Lexical), Excalidraw canvas, CSV charts, wiki-links graph, E2E-in-CI: require browser-infra and large deps; shipping Mermaid + tests first gives the highest-value subset of Phase 3 honestly.
