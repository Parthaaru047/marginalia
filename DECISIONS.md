# Decisions

Running log of assumptions and trade-offs. Newest first.

## D8 — Phase 3 scope: Mermaid first, full block editor deferred
The mission asks for a TipTap/Lexical-class block editor with canvas, charts, embeds, wiki-links, etc. That is a multi-week rewrite with heavy deps (each of Mermaid/Excalidraw/tldraw adds hundreds of KB). Decision: implement **Mermaid diagrams-as-code** now (the highest-value visual type, lazy-loaded, dark-mode aware, editable source, error feedback) inside the existing markdown pipeline, and **defer** the full editor rewrite, canvas, CSV charts, and graph view. Rationale: notes are markdown end-to-end; adding a fence-based `mermaid` block keeps them editable, exportable, and data-preserving without risking the working generate→library flow. The AI prompt now also emits mermaid blocks for flowcharts, so users get visuals immediately.

## D7 — Quota refund strategy
Rather than moving quota consumption after generation (which would allow race-abuse of concurrent requests), the quota RPC stays *before* generation, and a new `rpc_refund_note_quota` is called when generation fails. Rationale: preserves the anti-abuse ordering; refund is bounded (only on explicit failure paths) and idempotent per generation attempt.

## D6 — Truncated-stream guard
A note is only auto-saved when the stream completed with **no** `[[error:...]]` marker. Partials are surfaced to the user with an explicit error state instead of being silently stored. Rationale: silent half-notes are worse than an honest failure; the user can retry (quota refunded per D7).

## D5 — Model default unification
Single source of truth: `GEMINI_MODEL` env var, default **`gemini-2.5-flash-lite`** (current, widely available free-tier Flash model; the previously-hardcoded `gemini-3.5-flash-lite` is not a stable public id). Both `/api/generate` and `/api/test-key` share it, so "Test key" reflects what generation will actually use.

## D4 — Test-key rate limiting
Simple in-memory per-IP token bucket (5 req/min). Rationale: endpoint is stateless validation; a DB-backed limiter is overkill at this scale. Limitation (accepted): resets on server restart / per-instance — fine for staging; move to Redis/Supabase-backed before real production scale.

## D3 — Testing stack: Vitest, no browser E2E in this environment
Unit + regression tests run with Vitest (fast, TS-native). Playwright E2E requires browser binaries not installable here; recorded as backlog with the exact suites to add. Lighthouse/a11y checks also need a browser — documented as CI tasks.

## D2 — Staging deploy: Netlify (already configured in repo)
`netlify.toml` exists; staging target is the user's Netlify connection for this Bolt project. No separate staging DB is provisioned here; migrations ship as files in `supabase/migrations/` and must be applied to the target project before deploy. Sentry/analytics keys are placeholders in `.env.example` (not added as deps without user choice).

## D1 — BYOK stays client-side
Gemini key remains in browser localStorage (pre-existing product decision). Server never persists it. Revisit only if server-side proxying/key vault is requested.
