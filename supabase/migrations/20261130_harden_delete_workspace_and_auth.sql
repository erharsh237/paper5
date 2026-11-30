-- ==============================================================================
-- PAPER5 CRITICAL SECURITY MIGRATION: HARDEN WORKSPACE DELETION & AUTH RPCs
-- ==============================================================================
-- Date: 2026-11-30
-- Purpose:
--   1. Fix public.delete_workspace_completely(UUID) authorization bypass when
--      auth.uid() IS NULL and restrict direct client deletion to workspace OWNERS
--      only (matching api/workspace-members.js), while preserving trusted
--      service_role backend workflows.
--   2. Ensure anonymous/public execution remains revoked on
--      public.delete_workspace_completely(UUID) and public.get_email_by_username(TEXT).
--
-- Rollback Strategy:
--   Re-apply the previous function definition from
--   20261123_subscription_and_entitlement_hardening.sql if needed.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.delete_workspace_completely(target_workspace_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_uid UUID;
  jwt_role TEXT;
BEGIN
  jwt_role := COALESCE(auth.jwt() ->> 'role', '');
  caller_uid := auth.uid();

  -- Trusted backend workflows execute with service_role JWT
  IF jwt_role <> 'service_role' THEN
    IF caller_uid IS NULL THEN
      RAISE EXCEPTION 'Authentication required to delete a workspace.';
    END IF;

    IF NOT public.is_workspace_owner(target_workspace_id) THEN
      RAISE EXCEPTION 'Access denied: Only the workspace owner can permanently delete a workspace.';
    END IF;
  END IF;

  -- Set transaction-local session variable (bypasses compliance trigger safely without table locks)
  PERFORM set_config('paper5.deleting_ws', target_workspace_id::text, true);

  -- 1. Invalidate all pending invites
  DELETE FROM public.invites WHERE workspace_id::text = target_workspace_id::text;
  DELETE FROM public.workspace_invites WHERE workspace_id::text = target_workspace_id::text;

  -- 2. Delete all operational data
  DELETE FROM public.deadlines WHERE workspace_id::text = target_workspace_id::text;
  DELETE FROM public.sprints WHERE workspace_id::text = target_workspace_id::text;
  DELETE FROM public.meetings WHERE workspace_id::text = target_workspace_id::text;
  DELETE FROM public.audit_logs WHERE workspace_id::text = target_workspace_id::text;
  DELETE FROM public.evidence WHERE workspace_id::text = target_workspace_id::text;
  DELETE FROM public.extra_work WHERE workspace_id::text = target_workspace_id::text;

  -- 3. Delete members cleanly (compliance trigger checks paper5.deleting_ws)
  DELETE FROM public.workspace_members WHERE workspace_id::text = target_workspace_id::text;

  -- 4. Delete the workspace row
  DELETE FROM public.workspaces WHERE id::text = target_workspace_id::text;

  RETURN jsonb_build_object(
    'success', true,
    'workspace_id', target_workspace_id,
    'message', 'Workspace and all associated data permanently eradicated.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.delete_workspace_completely(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_workspace_completely(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.delete_workspace_completely(UUID) TO authenticated, service_role;

DO $$
DECLARE
  fn_sig TEXT;
BEGIN
  FOR fn_sig IN
    SELECT pg_get_function_identity_arguments(p.oid)
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'get_email_by_username'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.get_email_by_username(%s) FROM PUBLIC;', fn_sig);
    EXECUTE format('REVOKE ALL ON FUNCTION public.get_email_by_username(%s) FROM anon;', fn_sig);
    EXECUTE format('REVOKE ALL ON FUNCTION public.get_email_by_username(%s) FROM authenticated;', fn_sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.get_email_by_username(%s) TO service_role;', fn_sig);
  END LOOP;
END;
$$;
