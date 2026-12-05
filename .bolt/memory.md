# Project memory

## Product intent & audience

- Next.js app: AI-generated educational notes via Gemini, organized **subject → unit → topic** (topics in numbered syllabus order). BYOK: users supply their own Gemini API key, stored client-side.
- Auth via Supabase; Razorpay payments route exists (billing tier with a monthly quota of ~10 free notes).
- Now undergoing a major redesign under the name **"Marginalia"** — notes living beside/around content; positions as a calm, premium reading-and-thinking tool. Audience: students/educators; technical enough for API keys.
- Active multi-phase plan: Phase 0 audit → Phase 1 bug fixes → Phase 2 UI redesign → Phase 3 visual blocks in notes → Phase 4 testing → Phase 5 staging deploy.

## Brand personality & voice

- Explanatory and helpful; errors guide users to specific fixes.
- New design voice: calm, editorial, distraction-free — "quiet confidence of a well-set book page."

## Visual design & UX direction

- **Phase 2 redesign direction**: design system first (color, type, spacing, radii, shadows, motion tokens via CSS variables). Serif for reading content, clean sans for UI; comfortable line length/height.
- **Themes**: light, dark, and sepia/paper; follow system preference with manual toggle.
- **Layout**: collapsible sidebar (folders, tags, search), focused main editor, optional right "margin" panel (annotations, outline, linked notes). Command palette (Cmd/Ctrl+K), keyboard shortcuts + help overlay.
- Fast full-text search with highlighted matches, tag/date/type filters. Responsive (44px touch targets), subtle animation respecting `prefers-reduced-motion`, WCAG 2.2 AA.
- Onboarding walkthrough + pre-filled sample note; polished empty states, skeletons, toasts, confirmation dialogs with undo where possible.
- **Phase 3 block editor** (TipTap/Lexical/BlockNote class): slash menu, markdown round-trip, Mermaid diagrams, freehand canvas block, charts from tables/CSV, KaTeX, annotated images, sortable tables, code blocks with copy, callouts/toggles/columns/timeline, safe embeds, `[[wiki-links]]` with backlinks + graph view. Heavy libs (Mermaid, canvas, charts) must be lazy-loaded.
- **"Visualize this"** action: suggests best visual for selected text (flowchart/timeline/table/mind map/chart); AI layer pluggable behind an interface with rule-based fallback. Generated visuals stay editable/exportable, work in dark mode, accessible with text fallback.
- Export: PDF, Markdown, HTML, PNG/SVG per diagram; optional read-only share links.
- Prior UX patterns (may carry over): notes library as primary surface; granular, actionable error messages.

## Decisions, constraints & rationale

- **Audit findings (Phase 0, to fix in Phase 1)**:
  - P1: quota consumed *before* generation attempt — failed generations burn quota with no refund path (`rpc_consume_note_quota` ordering).
  - P1: truncated streams silently saved as complete notes (error marker stripped, ≥40-char partials accepted).
  - P2: no cancel/timeout on hung streams; 429 backoff blocks up to 60s with no countdown.
  - P2: inconsistent model defaults — generate route `gemini-3.5-flash-lite` vs test-key route `gemini-2.5-flash-lite`; test-key can pass while generation fails.
  - P2: unauthenticated test-key endpoint usable as free-tier rate amplifier; needs rate limiting.
  - Auth provider solid; BYOK client-side storage is a documented decision, not a bug.
- Every bug fix needs a regression test; fix root causes, no try/catch band-aids; no silent data loss.
- Preserve existing user data; schema changes need tested migrations with rollback plan.
- Work in small commits on a feature branch; unmeetable requirements go to `DECISIONS.md` with closest alternative.
- Deliverables include `AUDIT.md`, `CHANGELOG.md`, `DECISIONS.md`, `README.md`, `TESTING.md`, staging URL + credentials, final report with prioritized backlog.
- Prior decisions likely superseded by redesign: granular generate-route error messages, save-vs-test key separation, `GEMINI_MODEL` env var (default previously `gemini-2.5-flash`), multi-level library sort ordering (newest subject/unit first, syllabus order within units) — carry over logic/data, not necessarily UI.

## Open questions & assumptions

- Which block editor library will be chosen (TipTap/ProseMirror vs Lexical vs BlockNote) — and whether any existing editor warrants keeping.
- Whether existing notes-library UI survives the "discard current look" redesign or only its data/logic.
- Correct current free-tier Gemini model id; model defaults need unification.
- Whether Razorpay/payments flow needs changes under the redesign; audit of Razorpay route + SQL migrations still pending.
- Server-side key storage / multi-provider support remains unresolved (pre-existing question).
- Whether other content types beyond notes are planned.