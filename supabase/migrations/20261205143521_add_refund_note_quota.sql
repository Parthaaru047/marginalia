-- Refund one note-generation quota slot for a user.
-- Called by /api/generate when a generation attempt fails after the
-- quota was already consumed, so users never lose quota for failed notes.

CREATE OR REPLACE FUNCTION public.rpc_refund_note_quota(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_period_start date;
BEGIN
  v_period_start := date_trunc('month', now())::date;

  DELETE FROM public.usage_events
  WHERE id = (
    SELECT id FROM public.usage_events
    WHERE user_id = p_user_id
      AND kind = 'note'
      AND created_at >= v_period_start
    ORDER BY created_at DESC
    LIMIT 1
  );

  RETURN FOUND;
END;
$$;

GRANT EXECUTE ON FUNCTION public.rpc_refund_note_quota(uuid) TO service_role;
REVOKE EXECUTE ON FUNCTION public.rpc_refund_note_quota(uuid) FROM PUBLIC, anon, authenticated;
