-- ==============================================================================
-- Migration: 20261210_lifecycle_email_templates.sql
-- Purpose:
--   Track automated lifecycle, retention, upgrade, event, and seasonal
--   (Christmas & New Year) email templates per user with idempotency.
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.lifecycle_email_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'lifecycle',
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'skipped', 'failed')),
  skip_reason TEXT,
  resend_id TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_lifecycle_email_user_key UNIQUE (user_id, template_key)
);

CREATE INDEX IF NOT EXISTS idx_lifecycle_email_logs_user_sent
  ON public.lifecycle_email_logs (user_id, sent_at DESC);

CREATE INDEX IF NOT EXISTS idx_lifecycle_email_logs_key
  ON public.lifecycle_email_logs (template_key, status);

ALTER TABLE public.lifecycle_email_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own lifecycle email logs" ON public.lifecycle_email_logs;
CREATE POLICY "Users can view own lifecycle email logs"
  ON public.lifecycle_email_logs
  FOR SELECT
  USING (auth.uid() = user_id);

COMMIT;
