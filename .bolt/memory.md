# Project memory

## Product intent & audience

- Next.js app: AI-generated educational notes via Gemini, organized **subject → unit → topic** (numbered syllabus order). BYOK: users supply their own Gemini API key, stored client-side.
- Auth via Supabase; Razorpay payments route exists (billing tier with ~10 free notes/month quota).
- Redesigned as **"Marginalia"** — calm, premium reading-and-thinking tool for students/educators.
- Multi-phase plan: Phase 0 audit → Phase 1 bug fixes → Phase 2 UI redesign → Phase 3 visual blocks in notes → Phase 4 testing → Phase 5 staging deploy.
- **Latest: Apple-style glassmorphism pass** — pill buttons, oversized radii, stronger frosted glass, spring animations. Build clean, 15/15 tests pass.

## Brand personality & voice

- Explanatory and helpful; errors guide users to specific fixes.
- Calm, editorial, distraction-free — now expressed via an Apple-like material language.

## Visual design & UX direction

- **Apple-style layer (current)**:
  - Fully pill-shaped buttons (iOS-control feel) with press-down squeeze on tap; outline/secondary buttons get frosted-glass backgrounds.
  - Large tablet-style corner radii on cards/panels (stat cards, plan card, setup rows, note list rows).
  - Heavier liquid glass: stronger blur + saturation, hairline inner light outline (Apple material). Appearance presets (Solid/Soft/Medium/Liquid + tint slider) still layer on top.
  - Spring entrance animations on dashboard, library, settings; cards lift/scale on hover; all motion respects `prefers-reduced-motion`.
- Liquid-glass design system beneath: frosted sidebar, mobile header, dashboard quick links, settings panels, landing/pricing headers; Settings → **Appearance** consolidates glass strength, ambient tint, theme families (Ink & Paper, Sage Studio) light/dark; prefs persist client-side, no first-load flicker; Solid preset = fully opaque.
- Broader redesign: CSS variable tokens; serif for reading, clean sans for UI; light/dark/sepia themes with system detection + manual toggle.
- Layout: collapsible sidebar (folders, tags, search), focused editor, optional right "margin" panel; Cmd/Ctrl+K palette, keyboard shortcuts + help overlay.
- Fast full-text search with highlights/filters; responsive (44px targets), WCAG 2.2 AA.
- Onboarding walkthrough, sample note, polished empty states, skeletons, toasts, confirmation dialogs with undo.
- **Phase 3 block editor** (TipTap/Lexical/BlockNote class): slash menu, markdown round-trip, Mermaid, freehand canvas, charts from tables/CSV, KaTeX, annotated images, sortable tables, code blocks with copy, callouts/toggles/columns/timeline, safe embeds, `[[wiki-links]]` with backlinks + graph view. Heavy libs lazy-loaded.
- **"Visualize this"** action: suggests best visual for selected text; pluggable AI with rule-based fallback; editable/exportable, dark-mode safe, accessible text fallback.
- Export: PDF, Markdown, HTML, PNG/SVG per diagram; optional read-only share links.

## Decisions, constraints & rationale

- **Phase 0 audit findings (Phase 1 fixes pending)**:
  - P1: quota consumed *before* generation attempt — failures burn quota, no refund (`rpc_consume_note_quota` ordering).
  - P1: truncated streams silently saved as complete notes (error marker stripped, ≥40-char partials accepted).
  - P2: no cancel/timeout on hung streams; 429 backoff blocks up to 60s with no countdown.
  - P2: inconsistent model defaults (`gemini-3.5-flash-lite` vs `gemini-2.5-flash-lite`); test-key can pass while generation fails.
  - P2: unauthenticated test-key endpoint usable as rate amplifier; needs rate limiting.
- BYOK client-side storage is a documented decision, not a bug.
- Bug fixes need regression tests; fix root causes; no silent data loss; schema changes need tested migrations with rollback.
- Small commits on a feature branch; unmeetable requirements go to `DECISIONS.md`. Deliverables: `AUDIT.md`, `CHANGELOG.md`, `DECISIONS.md`, `README.md`, `TESTING.md`, staging URL + credentials, final report with prioritized backlog.
- Pre-redesign decisions likely superseded: granular generate-route error messages, save-vs-test key separation, `GEMINI_MODEL` env var, library sort ordering — carry over logic/data, not UI.

## Open questions & assumptions

- Block editor library choice (TipTap vs Lexical vs BlockNote) undecided.
- Correct current free-tier Gemini model id; model defaults need unification.
- Whether Razorpay/payments flow changes under the redesign; Razorpay route + SQL migration audit pending.
- Server-side key storage / multi-provider support unresolved.
- Whether content types beyond notes are planned.
- Whether Apple glass treatment should extend to notes editor surface and block editor chrome in later phases.