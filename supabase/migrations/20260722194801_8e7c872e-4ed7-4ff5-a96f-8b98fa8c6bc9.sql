
CREATE POLICY "module-covers read authenticated" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'module-covers');
CREATE POLICY "module-covers insert admin" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'module-covers' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "module-covers update admin" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'module-covers' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "module-covers delete admin" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'module-covers' AND public.has_role(auth.uid(), 'admin'));
