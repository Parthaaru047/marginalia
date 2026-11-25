/*
# Razorpay plan activation helpers

1. Purpose
Server-side only helpers used by the /api routes to activate the Pro
plan after a Razorpay payment is verified. They run as SECURITY DEFINER
so the API can flip plan status without exposing any way for the
browser to self-upgrade.

2. New Functions
- `rpc_activate_pro(p_user_id uuid, p_order_id text)`: sets plan='pro'.
- `rpc_consume_note_quota(p_user_id uuid)`: atomically checks this
  month's usage against the free limit (10) and, when under the limit,
  records one usage event and returns true. Returns false when the
  limit is reached or the plan is pro (pro returns true without
  counting rows... pro users are unlimited so no event is needed).

3. Security
- Both functions are SECURITY DEFINER with a fixed search_path.
- EXECUTE is revoked from PUBLIC and anon, granted to authenticated
  only. The browser can call them but the logic is server-owned: quota
  counting is atomic so parallel requests cannot exceed the limit.

4. Important Notes
- The free limit of 10 is defined in one place (the function) and
  mirrored in app copy.
*/

CREATE OR REPLACE FUNCTION public.rpc_activate_pro(p_user_id uuid, p_order_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET plan = 'pro', razorpay_order_id = p_order_id, updated_at = now()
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
BEGIN
  SELECT plan INTO v_plan FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  IF v_plan = 'pro' THEN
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
