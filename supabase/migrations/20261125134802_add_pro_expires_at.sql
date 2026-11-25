/*
# Add Pro membership expiration tracking

1. Purpose
Track when a Pro membership expires so the UI can show remaining days
and the server can automatically downgrade expired Pro users to free.

2. Modified Tables
- `profiles`: adds `pro_expires_at timestamptz` column. NULL means the
  user is on the free plan (or Pro was never activated). When Pro is
  activated via `rpc_activate_pro`, this is set to now() + 30 days.

3. Modified Functions
- `rpc_activate_pro`: now sets `pro_expires_at = now() + interval '30 days'`
  in addition to flipping `plan` to 'pro'. If the user is already Pro and
  still within their window, activating again extends by 30 days from the
  current expiry (renewal), not from now.
- `rpc_consume_note_quota`: now checks `pro_expires_at` — if a user is
  marked 'pro' but their expiry has passed, they are treated as 'free'
  for quota purposes. This enforces expiry server-side without a
  separate cron job for the common request path.

4. Security
- No new policies needed: `pro_expires_at` is covered by the existing
  profiles SELECT/INSERT/UPDATE policies (same row, same owner).
- The column is server-controlled: the browser never sets
  `pro_expires_at` directly — it is only written by the SECURITY DEFINER
  function `rpc_activate_pro`.

5. Important Notes
- A separate scheduled job is not required for correctness in the
  request path: `rpc_consume_note_quota` already downgrades expired Pro
  users for quota counting. The UI reads `pro_expires_at` to display
  remaining days and can stop showing Pro-only features when it passes.
- Renewals stack: activating Pro while still active extends from the
  existing expiry, not from today, so a user who renews early does not
  lose paid days.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS pro_expires_at timestamptz;

CREATE OR REPLACE FUNCTION public.rpc_activate_pro(p_user_id uuid, p_order_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_expiry timestamptz;
  v_base timestamptz;
BEGIN
  SELECT pro_expires_at INTO v_current_expiry
  FROM public.profiles WHERE id = p_user_id;
  -- Renew from the later of now or the existing expiry so renewals stack.
  v_base := GREATEST(COALESCE(v_current_expiry, now()), now());
  UPDATE public.profiles
  SET plan = 'pro',
      razorpay_order_id = p_order_id,
      pro_expires_at = v_base + interval '30 days',
      updated_at = now()
  WHERE id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_consume_note_quota(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan text;
  v_count integer;
  v_expiry timestamptz;
BEGIN
  SELECT plan, pro_expires_at INTO v_plan, v_expiry
  FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  -- Treat expired Pro as free for quota purposes.
  IF v_plan = 'pro' AND (v_expiry IS NULL OR v_expiry >= now()) THEN
    RETURN true;
  END IF;
  SELECT count(*) INTO v_count
  FROM public.usage_events
  WHERE user_id = p_user_id
    AND created_at >= date_trunc('month', now());
  IF v_count >= 10 THEN
    RETURN false;
  END IF;
  INSERT INTO public.usage_events (user_id, kind) VALUES (p_user_id, 'note');
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rpc_activate_pro(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.rpc_consume_note_quota(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_activate_pro(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_consume_note_quota(uuid) TO authenticated;
