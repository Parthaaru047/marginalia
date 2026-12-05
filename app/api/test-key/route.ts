import type { NextRequest } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { getGeminiModel } from '@/lib/gemini-model';

export const runtime = 'nodejs';

// Simple per-IP token bucket: 5 requests per minute per IP.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const buckets = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;
  const hits = (buckets.get(ip) ?? []).filter((t) => t > windowStart);
  if (hits.length >= MAX_REQUESTS) {
    buckets.set(ip, hits);
    return true;
  }
  hits.push(now);
  buckets.set(ip, hits);
  // Opportunistic cleanup so the map cannot grow unbounded.
  if (buckets.size > 1000) {
    for (const [key, times] of buckets) {
      if (!times.some((t) => t > windowStart)) buckets.delete(key);
    }
  }
  return false;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';
  if (rateLimited(ip)) {
    return Response.json(
      { ok: false, message: 'Too many key checks in a minute. Wait a moment and try again.' },
      { status: 429 }
    );
  }

  const apiKey = req.headers.get('x-gemini-key');
  if (!apiKey) {
    return Response.json(
      { ok: false, message: 'No key provided.' },
      { status: 400 }
    );
  }
  try {
    const ai = new GoogleGenAI({ apiKey });
    const candidates = [
      getGeminiModel(),
      'gemini-3.5-flash-lite',
      'gemini-2.5-flash-lite',
    ].filter((m, i, arr) => arr.indexOf(m) === i);
    let text = '';
    let lastErr: unknown;
    for (const model of candidates) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: 'Reply with exactly: OK',
        });
        text = res.text?.trim() ?? '';
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        const message = (err as { message?: string }).message ?? '';
        // Try the next model id when this one is not available for the key.
        if (/not found|not supported|unsupported/i.test(message)) continue;
        if ((err as { status?: number }).status === 404) continue;
        break;
      }
    }
    if (lastErr) throw lastErr;
    if (text.toUpperCase().includes('OK')) {
      return Response.json({ ok: true, message: 'Key works. You are set.' });
    }
    return Response.json({
      ok: false,
      message: 'The key connected but returned an unexpected answer. Try again.',
    });
  } catch (err) {
    const status = (err as { status?: number }).status;
    const message = (err as { message?: string }).message ?? '';
    if (status === 400 || /API key not valid|API_KEY_INVALID/i.test(message)) {
      return Response.json({
        ok: false,
        message:
          'Gemini rejected that key. Go to aistudio.google.com/apikey, create a fresh key, and paste the whole thing.',
      });
    }
    if (status === 403) {
      return Response.json({
        ok: false,
        message:
          'That key does not have permission for the Generative Language API. Enable it in Google AI Studio, then test again.',
      });
    }
    if (status === 429) {
      return Response.json({
        ok: false,
        message:
          'The key works but has hit its per-minute free-tier limit. Wait about a minute and test again.',
      });
    }
    if (status === 404 || /not found|not supported/i.test(message)) {
      return Response.json({
        ok: false,
        message: `The model "${getGeminiModel()}" is not available for this key. Update the GEMINI_MODEL setting to a current free-tier Flash model from ai.google.dev/gemini-api/docs/models.`,
      });
    }
    if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network/i.test(message)) {
      return Response.json({
        ok: false,
        message:
          'The server could not reach Google at all — this looks like a network or firewall issue, not your key. Try again in a moment.',
      });
    }
    return Response.json({
      ok: false,
      message:
        'Gemini did not answer. Check the key first; if it still fails, the network between our server and Google may be briefly down.',
    });
  }
}
