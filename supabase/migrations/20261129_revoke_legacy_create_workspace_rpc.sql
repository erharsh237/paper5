-- Migration: Revoke direct client EXECUTE on legacy create_new_workspace RPC
-- Impact: Prevents authenticated/anon clients from invoking legacy create_new_workspace directly;
-- all workspace creation must flow through provision_new_workspace_atomic or /api/workspace-members.
-- Do NOT apply automatically without release review.

REVOKE EXECUTE ON FUNCTION public.create_new_workspace(TEXT, UUID, UUID) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.create_new_workspace(TEXT, UUID, UUID) FROM anon;
