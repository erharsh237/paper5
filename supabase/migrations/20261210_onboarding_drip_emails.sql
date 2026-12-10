-- ==============================================================================
-- Migration: 20261210_onboarding_drip_emails.sql
-- Purpose:
--   1. Add onboarding opt-out fields on public.users for CAN-SPAM / GDPR
--      compliant unsubscribe handling.
--   2. Create public.onboarding_email_logs to guarantee idempotent delivery of
--      the 7-step automated onboarding drip sequence (at most once per step).
-- ==============================================================================

BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS onboarding_unsubscribed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS onboarding_unsubscribed_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.onboarding_email_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  step INTEGER NOT NULL CHECK (step >= 1 AND step <= 7),
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'skipped', 'failed')),
  skip_reason TEXT,
  resend_id TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_onboarding_email_user_step UNIQUE (user_id, step)
);

CREATE INDEX IF NOT EXISTS idx_onboarding_email_logs_user_sent
  ON public.onboarding_email_logs (user_id, sent_at DESC);

ALTER TABLE public.onboarding_email_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own onboarding email logs" ON public.onboarding_email_logs;
CREATE POLICY "Users can view own onboarding email logs"
  ON public.onboarding_email_logs
  FOR SELECT
  USING (auth.uid() = user_id);

COMMIT;
