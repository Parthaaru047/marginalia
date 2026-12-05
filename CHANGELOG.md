# Changelog

## 2025-12-05 — Hardening + diagrams release

### Fixed
- **P1: failed generations no longer burn quota.** New `rpc_refund_note_quota` database function; `/api/generate` refunds a user's monthly generation slot when the note stream fails.
- **P1: truncated streams are never saved as complete notes.** A stream that ends with an error marker now fails the topic (shown in the queue as failed, retryable) instead of silently storing a partial note.
- **P2: unified Gemini model default** across `/api/generate` and `/api/test-key` via `lib/gemini-model.ts` (`GEMINI_MODEL` env var, default `gemini-2.5-flash-lite`), so "Test key" reflects what generation actually uses.
- **P2: `/api/test-key` is now rate-limited** (5 requests/minute per IP) to prevent use as a key-probing amplifier.

### Added
- **Mermaid diagrams in notes.** AI-generated notes now include real diagrams (flowcharts, state machines, ER diagrams, mind maps) rendered live from fenced `mermaid` blocks: lazy-loaded (~1 MB loaded only when a diagram appears), theme-aware light/dark, strict security mode, with a View source / View diagram toggle and clear syntax-error feedback. Existing markdown pipeline (cleaning, KaTeX, tables) unchanged and fully tested.
- **Health check endpoint** `GET /api/health` for staging smoke tests.
- **Test suite**: Vitest with 15 unit + regression tests covering the markdown cleaner, bulk-export combiner, the two P1 fixes, and the model-default contract. Run with `npm test`.

### Docs
- `AUDIT.md` (Phase 0 findings), `DECISIONS.md` (assumptions/trade-offs), `TESTING.md`.

### Known deferred work
See `DECISIONS.md` D8 and the backlog in the final report: full block editor (TipTap-class), freehand canvas, CSV charts, wiki-link graph, browser E2E suite, CSP headers.
