-- Fotos: cada cuenta solo sube y borra archivos en las carpetas de SUS negocios
-- (la ruta es <id del negocio>/<archivo>). Antes bastaba tener sesión.
-- Cuentan todos los negocios de la cuenta, también los que aún no son visibles.
-- OJO: `objects.name` va calificado; sin eso, dentro del subquery `name` sería el del negocio.
begin;

alter policy "Autenticados suben fotos" on storage.objects
  with check (bucket_id = 'business-photos' and exists (
    select 1 from public.businesses b
     where b.id::text = (storage.foldername(objects.name))[1] and b.owner_id = auth.uid()));

alter policy "Autenticados borran fotos" on storage.objects
  using (bucket_id = 'business-photos' and exists (
    select 1 from public.businesses b
     where b.id::text = (storage.foldername(objects.name))[1] and b.owner_id = auth.uid()));

commit;
