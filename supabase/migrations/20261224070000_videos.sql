-- Projects can hold short videos too.
update storage.buckets
  set file_size_limit = 52428800, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'image/gif', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']
  where id = 'media';
