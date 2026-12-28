-- ملفات المكتب (المستندات والنسخ الاحتياطية) لا يصل إليها إلا من رفعها.
alter policy kb_docs_auth_paths on storage.objects
using (bucket_id = 'kb-docs' and owner_id = (select auth.uid())::text and (storage.foldername(name))[1] = any (array['_backup','_cfg','clients','cases']))
with check (bucket_id = 'kb-docs' and owner_id = (select auth.uid())::text and (storage.foldername(name))[1] = any (array['_backup','_cfg','clients','cases']));
