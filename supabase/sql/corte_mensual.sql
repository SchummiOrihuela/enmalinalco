-- Corte mensual y permisos del resumen Ocēlōtl (31-dic-2026).
-- El corte nunca corrió desde el cron: la API de Supabase carga `safeupdate`, que rechaza
-- cualquier UPDATE sin WHERE, también dentro de una función. Por eso lleva WHERE.
create or replace function public.snapshot_monthly_views()
returns void
language sql
security definer
set search_path = public
as $$
  update public.businesses
     set views_last_month            = coalesce(view_count, 0),
         whatsapp_clicks_last_month  = coalesce(whatsapp_clicks, 0),
         phone_clicks_last_month     = coalesce(phone_clicks, 0),
         maps_clicks_last_month      = coalesce(maps_clicks, 0),
         instagram_clicks_last_month = coalesce(instagram_clicks, 0),
         facebook_clicks_last_month  = coalesce(facebook_clicks, 0)
   where id is not null;
$$;
revoke execute on function public.snapshot_monthly_views() from public, anon, authenticated;
grant execute on function public.snapshot_monthly_views() to service_role;

-- El reporte corre con service_role y leía vacío: faltaban estos permisos.
grant select on public.events, public.business_hours to service_role;

-- Una sola vez (31-dic-2026): recorre el corte del 14-oct al 1-dic, con lo registrado en
-- `events` durante diciembre y sin robots, para que "este mes" sea diciembre.
with d as (
  select b.id,
         count(e.*) filter (where e.kind = 'view')      as v,
         count(e.*) filter (where e.kind = 'whatsapp')  as w,
         count(e.*) filter (where e.kind = 'phone')     as p,
         count(e.*) filter (where e.kind = 'maps')      as m,
         count(e.*) filter (where e.kind = 'instagram') as i,
         count(e.*) filter (where e.kind = 'facebook')  as f
    from public.businesses b
    left join public.events e
      on e.business_id = b.id and not e.es_bot and e.created_at >= '2026-12-01 06:00+00'
   group by b.id)
update public.businesses b
   set views_last_month            = greatest(coalesce(b.view_count, 0) - d.v, 0),
       whatsapp_clicks_last_month  = greatest(coalesce(b.whatsapp_clicks, 0) - d.w, 0),
       phone_clicks_last_month     = greatest(coalesce(b.phone_clicks, 0) - d.p, 0),
       maps_clicks_last_month      = greatest(coalesce(b.maps_clicks, 0) - d.m, 0),
       instagram_clicks_last_month = greatest(coalesce(b.instagram_clicks, 0) - d.i, 0),
       facebook_clicks_last_month  = greatest(coalesce(b.facebook_clicks, 0) - d.f, 0)
  from d where d.id = b.id;
