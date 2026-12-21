-- Reminder mails must be idempotent: the cron claims a reminder with a
-- compare-and-set update (SET reminder_*_sent_at = now WHERE ... IS NULL)
-- before sending, so a second run that day or a parallel manual POST can
-- never mail the same reminder twice.
ALTER TABLE capsules ADD COLUMN IF NOT EXISTS reminder_7d_sent_at TIMESTAMPTZ;
ALTER TABLE capsules ADD COLUMN IF NOT EXISTS reminder_1d_sent_at TIMESTAMPTZ;
