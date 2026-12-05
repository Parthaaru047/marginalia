# Testing

## Run the suite

```bash
npm test          # single run (vitest)
npm run test:watch
npm run typecheck # tsc --noEmit
npm run build     # production build incl. type check
```

## What is covered

| File | Covers |
|---|---|
| `tests/markdown-pipeline.test.ts` | `cleanMarkdown` (fence repair, unwrapping, idempotence), `demoteHeadings`, `combineNotes` (bulk export structure) |
| `tests/regression-stream.test.ts` | P1 fixes: error-marker contract for truncated streams; quota-refund conditions |
| `tests/gemini-model.test.ts` | P2 fix: single shared model default + env override |

Regression rule: every bug fixed in Phase 1 has a pinned test here.

## Not in this environment (requires browser/CI infra)

- **Playwright E2E** — sign-up, generate flow, exports, theme switching, mobile viewport. Needs `npx playwright install` (browser binaries unavailable here); the suites to write are listed in the final report backlog.
- **Lighthouse / axe** — same browser requirement. Targets: Perf ≥ 90, A11y ≥ 95.
- **Razorpay flow** — requires live keys; test in staging with Razorpay test-mode credentials.
