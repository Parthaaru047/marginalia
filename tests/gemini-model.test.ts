import { describe, it, expect } from 'vitest';
import { getGeminiModel, DEFAULT_GEMINI_MODEL } from '@/lib/gemini-model';

describe('P2 regression: unified Gemini model default', () => {
  it('defaults to the current free-tier lite flash model', () => {
    expect(DEFAULT_GEMINI_MODEL).toBe('gemini-2.5-flash-lite');
  });

  it('prefers the GEMINI_MODEL env override', () => {
    process.env.GEMINI_MODEL = 'gemini-test-model';
    expect(getGeminiModel()).toBe('gemini-test-model');
    delete process.env.GEMINI_MODEL;
  });
});
