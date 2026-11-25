import { createClient } from '@supabase/supabase-js';

export function createBrowserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

let cached: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabase() {
  if (!cached) cached = createBrowserClient();
  return cached;
}
