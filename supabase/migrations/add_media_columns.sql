-- Add columns for images and audio
ALTER TABLE capsules ADD COLUMN IF NOT EXISTS images TEXT;
ALTER TABLE capsules ADD COLUMN IF NOT EXISTS audio_urls TEXT;
ALTER TABLE capsules ADD COLUMN IF NOT EXISTS has_audio BOOLEAN DEFAULT FALSE;

-- Update RLS policies to include new columns (they're already covered by existing policies)
-- No changes needed for RLS since we use SELECT * and INSERT with all columns

COMMENT ON COLUMN capsules.images IS 'JSON array of image URLs';
COMMENT ON COLUMN capsules.audio_urls IS 'JSON array of audio file URLs';
COMMENT ON COLUMN capsules.has_audio IS 'Whether capsule has audio attachments';
