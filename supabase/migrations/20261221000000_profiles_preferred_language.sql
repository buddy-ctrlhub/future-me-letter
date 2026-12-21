-- Live schema drift found during the 2026-12-21 live ritual recording:
-- profiles.preferred_language exists in schema.sql and is selected by the
-- delivery cron, trigger-delivery and /auth, but the column was missing in
-- production (PostgREST 42703), so language prefs never persisted and every
-- login/delivery logged a 400.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'de';
