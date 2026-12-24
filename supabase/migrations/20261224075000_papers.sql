-- Papers and case studies can be uploaded as PDFs.
update storage.buckets
  set allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'image/gif', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime', 'application/pdf']
  where id = 'media';
