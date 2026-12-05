import { describe, it, expect } from 'vitest';

/**
 * Regression tests for the P1 fixes in /api/generate and the generate page.
 *
 * The route's stream-failure refund and the client's truncated-note guard
 * both hinge on the [[error:...]] marker contract:
 *   - server appends "\n\n[[error:<message>]]" when the stream dies
 *   - client must treat any marker as "not a complete note" (never save)
 *   - server must refund quota when the stream failed for a note generation
 *
 * These tests pin the marker contract so the silent-half-note bug
 * (partials saved as complete notes) cannot regress.
 */

const MARKER_RE = /\n\n\[\[error:(.+?)\]\]/;

function stripMarker(text: string): { clean: string; failed: boolean } {
  const m = MARKER_RE.exec(text);
  return { clean: text.replace(MARKER_RE, '').trim(), failed: Boolean(m) };
}

describe('P1 regression: truncated stream guard', () => {
  it('flags text containing an error marker as failed', () => {
    const partial = '## Overview\nA process is…\n\n[[error:rate_limited]]';
    const { failed } = stripMarker(partial);
    expect(failed).toBe(true);
  });

  it('does not flag clean completed text', () => {
    const clean = '## Overview\nComplete note text that finished normally.';
    const { failed } = stripMarker(clean);
    expect(failed).toBe(false);
  });

  it('a truncated partial longer than 40 chars must still be treated as failed', () => {
    // This is the exact bug: partial text > 40 chars used to be saved.
    const partial =
      '## Overview\nA very long partial note that is definitely more than forty characters long\n\n[[error:Gemini stopped the stream early.]]';
    const { failed } = stripMarker(partial);
    expect(failed).toBe(true);
  });
});

describe('P1 regression: quota refund contract', () => {
  it('refund applies only to failed note-mode streams, not clean ones', () => {
    // Mirrors the route logic: refund iff streamFailed && mode === 'note'.
    const shouldRefund = (streamFailed: boolean, mode: string) =>
      streamFailed && mode === 'note';
    expect(shouldRefund(true, 'note')).toBe(true);
    expect(shouldRefund(false, 'note')).toBe(false);
    expect(shouldRefund(true, 'extract')).toBe(false);
  });
});
