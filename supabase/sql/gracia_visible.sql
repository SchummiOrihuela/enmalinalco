-- Los 7 días de gracia que se le prometen a quien cancela no se cumplían: la web
-- pide "activo o en gracia" (src/lib/visibility.js), pero estas políticas solo
-- dejaban leer is_active, así que la ficha se ocultaba al terminar lo pagado.
-- Solo amplía la lectura pública a grace_until futuro; no toca datos ni permisos.
begin;

alter policy "Public puede ver negocios activos" on public.businesses
  using (is_active or grace_until > now());

alter policy "Public ve fotos de negocios activos" on public.business_photos
  using (exists (select 1 from public.businesses b
                  where b.id = business_photos.business_id and (b.is_active or b.grace_until > now())));

alter policy "Public ve horarios de negocios activos" on public.business_hours
  using (exists (select 1 from public.businesses b
                  where b.id = business_hours.business_id and (b.is_active or b.grace_until > now())));

alter policy "Public ve vacaciones de negocios activos" on public.vacations
  using (exists (select 1 from public.businesses b
                  where b.id = vacations.business_id and (b.is_active or b.grace_until > now())));

commit;
