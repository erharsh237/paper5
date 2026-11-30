-- ==============================================================================
-- PAPER5 PHASE 4 SECURITY MIGRATION: PROTECT WORKSPACE ENTITLEMENT FIELDS
-- ==============================================================================
-- Date: 2026-11-30
-- Purpose:
--   Prevent authenticated users (including workspace owners/admins) from
--   modifying workspace subscription, billing, or ownership fields directly via
--   Supabase PostgREST or client RPCs. Mirrors trg_protect_user_subscription_fields
--   on public.users.
--
-- Rollback Strategy:
--   DROP TRIGGER IF EXISTS trg_protect_workspace_subscription_fields ON public.workspaces;
--   DROP FUNCTION IF EXISTS public.protect_workspace_subscription_fields();
--
-- Existing-Data Compatibility:
--   BEFORE UPDATE trigger only; does not alter existing rows or backfill data.
--   Existing workspace creation (provision_new_workspace_atomic) and billing
--   endpoints (/api/select-plan, /api/owner, /api/admin) execute as service_role
--   or postgres and remain unaffected.
-- ==============================================================================

DROP TRIGGER IF EXISTS trg_protect_workspace_subscription_fields ON public.workspaces;
DROP FUNCTION IF EXISTS public.protect_workspace_subscription_fields() CASCADE;

CREATE OR REPLACE FUNCTION public.protect_workspace_subscription_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Allow trusted backend workflows executing as service_role or database owner
  IF COALESCE(auth.jwt() ->> 'role', '') = 'service_role'
     OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Block direct modification of workspace subscription/billing/ownership columns
  IF (
    NEW.billing_plan_id IS DISTINCT FROM OLD.billing_plan_id OR
    NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier OR
    NEW.billing_status IS DISTINCT FROM OLD.billing_status OR
    NEW.billing_interval IS DISTINCT FROM OLD.billing_interval OR
    NEW.grandfathered_workflow IS DISTINCT FROM OLD.grandfathered_workflow OR
    NEW.is_active IS DISTINCT FROM OLD.is_active OR
    NEW.created_by IS DISTINCT FROM OLD.created_by
  ) THEN
    RAISE EXCEPTION 'Entitlement Security Error: Direct modification of workspace subscription, billing, or ownership fields is prohibited.';
  END IF;

  -- Block nested JSONB entitlement manipulation inside public.workspaces.settings
  IF NEW.settings IS DISTINCT FROM OLD.settings THEN
    IF (
      (NEW.settings -> 'billing_plan_id') IS DISTINCT FROM (OLD.settings -> 'billing_plan_id') OR
      (NEW.settings -> 'subscription_tier') IS DISTINCT FROM (OLD.settings -> 'subscription_tier') OR
      (NEW.settings -> 'plan') IS DISTINCT FROM (OLD.settings -> 'plan') OR
      (NEW.settings -> 'planId') IS DISTINCT FROM (OLD.settings -> 'planId') OR
      (NEW.settings -> 'billing_status') IS DISTINCT FROM (OLD.settings -> 'billing_status') OR
      (NEW.settings -> 'billing_interval') IS DISTINCT FROM (OLD.settings -> 'billing_interval') OR
      (NEW.settings -> 'billing') IS DISTINCT FROM (OLD.settings -> 'billing') OR
      (NEW.settings -> 'invoices') IS DISTINCT FROM (OLD.settings -> 'invoices') OR
      (NEW.settings -> 'entitlements') IS DISTINCT FROM (OLD.settings -> 'entitlements') OR
      (NEW.settings -> 'feature_flags') IS DISTINCT FROM (OLD.settings -> 'feature_flags')
    ) THEN
      RAISE EXCEPTION 'Entitlement Security Error: Direct modification of workspace billing or entitlement metadata in settings is prohibited.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_workspace_subscription_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.protect_workspace_subscription_fields() FROM anon;
REVOKE ALL ON FUNCTION public.protect_workspace_subscription_fields() FROM authenticated;

CREATE TRIGGER trg_protect_workspace_subscription_fields
BEFORE UPDATE ON public.workspaces
FOR EACH ROW
EXECUTE FUNCTION public.protect_workspace_subscription_fields();
