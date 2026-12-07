# Project memory

## Product intent & audience

- Next.js app: AI-generated educational notes via Gemini, organized **subject → unit → topic** (topics in numbered syllabus order). BYOK: users supply their own Gemini API key, stored client-side.
- Auth via Supabase; Razorpay payments route exists (billing tier with a monthly quota of ~10 free notes).
- Redesigned under the name **"Marginalia"** — calm, premium reading-and-thinking tool for students/educators.
- Active multi-phase plan: Phase 0 audit → Phase 1 bug fixes → Phase 2 UI redesign → Phase 3 visual blocks in notes → Phase 4 testing → Phase 5 staging deploy.
- **Latest work: "liquid-glass revamp" completed and verified** — clean build, 15/15 tests pass.

## Brand personality & voice

- Explanatory and helpful; errors guide users to specific fixes.
- Calm, editorial, distraction-free — "quiet confidence of a well-set book page."

## Visual design & UX direction

- **Liquid-glass design system (now implemented)**:
  - Frosted-glass surfaces: sidebar, mobile header, dashboard quick-link cards, settings panels, landing/pricing headers — layered blur, inner light highlights, soft gradient-tinted shadows.
  - Settings → **Appearance** section consolidates all look-and-feel: glass strength (Solid / Soft / Medium / Liquid), ambient tint slider (edge color washes, none→full), theme family (Ink & Paper, Sage Studio) with light/dark modes.
  - All appearance prefs persist client-side and apply instantly, no flicker on first load. Solid preset = fully opaque for max readability.
- Broader redesign direction: design tokens via CSS variables; serif for reading content, clean sans for UI; light/dark/sepia themes follow system preference with manual toggle.
- Layout: collapsible sidebar (folders, tags, search), focused main editor, optional right "margin" panel; Cmd/Ctrl+K command palette, keyboard shortcuts + help overlay.
- Fast full-text search with highlighted matches, filters. Responsive (44px touch targets), `prefers-reduced-motion` respected, WCAG 2.2 AA.
- Onboarding walkthrough + sample note; polished empty states, skeletons, toasts, confirmation dialogs with undo.
- **Phase 3 block editor** (TipTap/Lexical/BlockNote class): slash menu, markdown round-trip, Mermaid, freehand canvas, charts from tables/CSV, KaTeX, annotated images, sortable tables, code blocks with copy, callouts/toggles/columns/timeline, safe embeds, `[[wiki-links]]` with backlinks + graph view. Heavy libs lazy-loaded.
- **"Visualize this"** action: suggests best visual for selected text; pluggable AI layer with rule-based fallback; visuals editable/exportable, dark-mode safe, accessible with text fallback.
- Export: PDF, Markdown, HTML, PNG/SVG per diagram; optional read-only share links.

## Decisions, constraints & rationale

- **Phase 0 audit findings (Phase 1 fixes pending)**:
  - P1: quota consumed *before* generation attempt — failed generations burn quota, no refund path (`rpc_consume_note_quota` ordering).
  - P1: truncated streams silently saved as complete notes (error marker stripped, ≥40-char partials accepted).
  - P2: no cancel/timeout on hung streams; 429 backoff blocks up to 60s with no countdown.
  - P2: inconsistent model defaults (`gemini-3.5-flash-lite` vs `gemini-2.5-flash-lite`); test-key can pass while generation fails.
  - P2: unauthenticated test-key endpoint usable as rate amplifier; needs rate limiting.
- BYOK client-side storage is a documented decision, not a bug.
- Every bug fix needs a regression test; fix root causes, no band-aids; no silent data loss; schema changes need tested migrations with rollback.
- Small commits on a feature branch; unmeetable requirements go to `DECISIONS.md`. Deliverables: `AUDIT.md`, `CHANGELOG.md`, `DECISIONS.md`, `README.md`, `TESTING.md`, staging URL + credentials, final report with prioritized backlog.
- Pre-redesign decisions likely superseded: granular generate-route error messages, save-vs-test key separation, `GEMINI_MODEL` env var, library sort ordering — carry over logic/data, not UI.

## Open questions & assumptions

- Block editor library choice (TipTap vs Lexical vs BlockNote) still undecided.
- Correct current free-tier Gemini model id; model defaults need unification.
- Whether Razorpay/payments flow changes under the redesign; Razorpay route + SQL migration audit pending.
- Server-side key storage / multi-provider support unresolved.
- Whether other content types beyond notes are planned.
- Whether glass surfaces should extend further (notes editor surface, block editor chrome) in later phases.