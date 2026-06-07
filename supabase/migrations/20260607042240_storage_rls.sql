-- ============================================================
-- Storage Bucket RLS — capsule-media
-- Users can only read/delete their own uploaded files
-- ============================================================

-- Create bucket if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('capsule-media', 'capsule-media', false)
ON CONFLICT (id) DO NOTHING;

-- Allow uploads only for authenticated users
DROP POLICY IF EXISTS "Authenticated users can upload" ON storage.objects;
CREATE POLICY "Authenticated users can upload" ON storage.objects
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated'
    AND bucket_id = 'capsule-media'
  );

-- Allow users to read their own files
DROP POLICY IF EXISTS "Users can read own files" ON storage.objects;
CREATE POLICY "Users can read own files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'capsule-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to delete their own files
DROP POLICY IF EXISTS "Users can delete own files" ON storage.objects;
CREATE POLICY "Users can delete own files" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'capsule-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- Feedback Table RLS
-- ============================================================

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can insert feedback" ON feedback;
CREATE POLICY "Anyone can insert feedback" ON feedback
  FOR INSERT WITH CHECK (true);

-- Only admins can view feedback (no real admin table, so restrict via service_role)
DROP POLICY IF EXISTS "Only admins can view feedback" ON feedback;
CREATE POLICY "Only admins can view feedback" ON feedback
  FOR SELECT USING (auth.role() = 'service_role');
