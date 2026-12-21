-- Uploads must land inside the caller's own folder (<uid>/<capsuleId>/...).
-- The original INSERT policy only checked "authenticated", which let any user
-- write into other users' folders, while SELECT/DELETE were already scoped to
-- storage.foldername(name)[1] = auth.uid().
DROP POLICY IF EXISTS "Authenticated users can upload" ON storage.objects;
CREATE POLICY "Users can upload to own folder" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'capsule-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
