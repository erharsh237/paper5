-- ==============================================================================
-- Migration: 20261208_fix_users_billing_trigger_and_override_sync.sql
-- Purpose:
--   1. Fix protect_user_subscription_fields() referencing non-existent
--      public.users.billing_interval column (which threw PostgreSQL 42703 on
--      every UPDATE to public.users).
--   2. Teach enforce_workspace_quota() and enforce_workspace_workflow_entitlements()
--      to check active non-expired rows in public.user_entitlement_overrides
--      before falling back to public.users.billing_plan_id.
--   3. Add public.user_entitlement_overrides to supabase_realtime publication.
-- ==============================================================================

BEGIN;

-- 1. Fix protect_user_subscription_fields() trigger function on public.users
CREATE OR REPLACE FUNCTION public.protect_user_subscription_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (
    NEW.billing_plan_id IS DISTINCT FROM OLD.billing_plan_id OR
    NEW.billing_status IS DISTINCT FROM OLD.billing_status
  ) THEN
    IF COALESCE(auth.jwt() ->> 'role', '') != 'service_role'
       AND current_user NOT IN ('postgres', 'supabase_admin') THEN
      RAISE EXCEPTION 'Entitlement Security Error: Direct modification of subscription fields is prohibited. Use the authorized plan selection endpoint.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 2. Resolve effective user tier including active admin overrides in DB triggers
CREATE OR REPLACE FUNCTION public.resolve_effective_user_plan(uid UUID)
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT COALESCE(
    (
      SELECT o.override_plan
      FROM public.user_entitlement_overrides o
      WHERE o.user_id = uid
        AND o.is_active = true
        AND (o.expires_at IS NULL OR o.expires_at > now())
      ORDER BY o.updated_at DESC
      LIMIT 1
    ),
    (
      SELECT u.billing_plan_id
      FROM public.users u
      WHERE u.id = uid
      LIMIT 1
    ),
    'starter'
  );
$$;

CREATE OR REPLACE FUNCTION public.enforce_workspace_workflow_entitlements()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_tier TEXT;
  target_wf TEXT;
BEGIN
  target_wf := COALESCE(NEW.settings->>'agile_workflow', 'kanban');

  IF TG_OP = 'UPDATE' AND NEW.grandfathered_workflow IS DISTINCT FROM OLD.grandfathered_workflow THEN
    IF COALESCE(auth.jwt() ->> 'role', '') != 'service_role' AND current_user != 'postgres' THEN
      NEW.grandfathered_workflow := OLD.grandfathered_workflow;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND (NEW.settings->>'agile_workflow' = OLD.settings->>'agile_workflow') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.grandfathered_workflow IS NOT NULL AND target_wf = OLD.grandfathered_workflow THEN
    RETURN NEW;
  END IF;

  owner_tier := public.resolve_effective_user_plan(NEW.created_by::uuid);

  IF owner_tier = 'starter' OR owner_tier = 'free' THEN
    IF target_wf NOT IN ('adhoc', 'kanban') THEN
      RAISE EXCEPTION 'Entitlement violation: Starter plan only includes Ad-hoc and Kanban workflows. Workflow "%" is locked.', target_wf;
    END IF;
  ELSIF owner_tier = 'team' THEN
    IF target_wf IN ('spotify', 'safe') THEN
      RAISE EXCEPTION 'Entitlement violation: Workflow "%" requires the Pro plan.', target_wf;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_workspace_quota()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  creator_uid UUID;
  user_tier TEXT;
  existing_owned_count INT;
  max_allowed INT;
BEGIN
  creator_uid := COALESCE(auth.uid(), NEW.created_by::uuid);
  IF creator_uid IS NULL THEN
    RETURN NEW;
  END IF;

  NEW.created_by := creator_uid;
  user_tier := public.resolve_effective_user_plan(creator_uid);

  max_allowed := CASE
    WHEN user_tier IN ('pro', 'scale', 'enterprise') THEN 10
    WHEN user_tier = 'team' THEN 5
    ELSE 1
  END;

  SELECT count(DISTINCT w.id) INTO existing_owned_count
  FROM public.workspaces w
  LEFT JOIN public.workspace_members wm ON wm.workspace_id = w.id
  WHERE (w.created_by::text = creator_uid::text)
     OR (wm.user_id::text = creator_uid::text AND wm.role IN ('owner', 'admin'));

  IF existing_owned_count >= max_allowed THEN
    RAISE EXCEPTION 'Workspace quota exceeded: Your % plan allows a maximum of % workspace(s). Please upgrade to create more.', user_tier, max_allowed;
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Enable realtime events for user_entitlement_overrides
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.user_entitlement_overrides;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

COMMIT;
