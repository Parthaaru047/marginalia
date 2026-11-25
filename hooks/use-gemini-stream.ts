'use client';

import { useCallback, useState } from 'react';
import { getSupabase } from '@/lib/supabase/client';
import { getGeminiKey } from '@/components/auth-provider';

interface StreamOptions {
  mode: 'extract' | 'note';
  body: Record<string, unknown>;
  onChunk?: (text: string) => void;
}

const RATE_MESSAGE =
  'Free Gemini limits let us run a few requests per minute. We are slowing down to stay within them — you can wait a moment and resume.';

export interface StreamResult {
  text: string;
  rateLimited: boolean;
  error: string | null;
}

export function useGeminiStream() {
  const [running, setRunning] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);

  const run = useCallback(
    async ({ mode, body, onChunk }: StreamOptions): Promise<StreamResult> => {
      const key = getGeminiKey();
      if (!key) {
        return {
          text: '',
          rateLimited: false,
          error: 'Add your free Gemini API key in Settings first. It takes a minute at aistudio.google.com.',
        };
      }
      const supabase = getSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        return {
          text: '',
          rateLimited: false,
          error: 'Your session expired. Sign in again to continue.',
        };
      }

      setRunning(true);
      setRateLimited(false);
      try {
        let attempts = 0;
        // Retry with backoff on 429 so free-tier users never lose work.
        for (;;) {
          const res = await fetch('/api/generate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-gemini-key': key,
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ mode, ...body }),
          });

          if (res.status === 429 && attempts < 3) {
            attempts++;
            setRateLimited(true);
            await new Promise((r) => setTimeout(r, 20000 * attempts));
            continue;
          }
          if (res.status === 429) {
            setRateLimited(true);
            return { text: '', rateLimited: true, error: RATE_MESSAGE };
          }

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            return {
              text: '',
              rateLimited: false,
              error:
                (data as { error?: string }).error ??
                `Something went wrong (${res.status}). Please try again.`,
            };
          }
          if (!res.body) {
            return { text: '', rateLimited: false, error: 'Empty response. Try again.' };
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let full = '';
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            full += chunk;
            onChunk?.(chunk);
          }

          const errorMarker = full.match(/\n\n\[\[error:(.+?)\]\]/);
          if (errorMarker) {
            full = full.replace(/\n\n\[\[error:.+?\]\]/, '');
            if (errorMarker[1] === 'rate_limited') {
              setRateLimited(true);
              return {
                text: full,
                rateLimited: true,
                error: RATE_MESSAGE,
              };
            }
            return { text: full, rateLimited: false, error: errorMarker[1] };
          }

          return { text: full, rateLimited: false, error: null };
        }
      } catch {
        return {
          text: '',
          rateLimited: false,
          error: 'We lost the connection mid-request. Check your internet and try again.',
        };
      } finally {
        setRunning(false);
      }
    },
    []
  );

  return { run, running, rateLimited };
}
