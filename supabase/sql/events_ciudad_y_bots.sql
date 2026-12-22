-- Ciudad de la visita + freno a robots (dic 2026). Aplicar ANTES de publicar la
-- app nueva; la app anterior sigue funcionando (p_city es opcional).
-- No borra nada: las vistas de robot quedan marcadas con es_bot = true.
begin;

alter table public.events add column if not exists city text;
alter table public.events add column if not exists es_bot boolean not null default false;

-- Se eliminan las firmas viejas: con dos versiones, la llamada sería ambigua.
drop function if exists public.track_view(uuid, text, text, text);
drop function if exists public.track_contact(uuid, text, text, text, text);

create or replace function public.track_view(
  bid uuid, p_ref text default null, p_country text default null, p_region text default null, p_city text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.businesses
     set view_count = coalesce(view_count, 0) + 1
   where id = bid and is_active = true;
  if found then
    insert into public.events (business_id, kind, ref, country, region, city)
    values (bid, 'view', nullif(p_ref, ''), nullif(p_country, ''), nullif(p_region, ''), nullif(left(p_city, 80), ''));
  end if;
end;
$$;

grant execute on function public.track_view(uuid, text, text, text, text) to anon, authenticated;

create or replace function public.track_contact(
  bid uuid, p_kind text, p_ref text default null, p_country text default null, p_region text default null, p_city text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind not in ('whatsapp', 'phone', 'maps', 'instagram', 'facebook', 'share') then
    return;
  end if;
  -- Los contadores existentes solo cubren estos 5 tipos (share es solo evento).
  update public.businesses
     set whatsapp_clicks  = coalesce(whatsapp_clicks, 0)  + (case when p_kind = 'whatsapp'  then 1 else 0 end),
         phone_clicks     = coalesce(phone_clicks, 0)     + (case when p_kind = 'phone'     then 1 else 0 end),
         maps_clicks      = coalesce(maps_clicks, 0)      + (case when p_kind = 'maps'      then 1 else 0 end),
         instagram_clicks = coalesce(instagram_clicks, 0) + (case when p_kind = 'instagram' then 1 else 0 end),
         facebook_clicks  = coalesce(facebook_clicks, 0)  + (case when p_kind = 'facebook'  then 1 else 0 end)
   where id = bid and is_active = true;
  if found then
    insert into public.events (business_id, kind, ref, country, region, city)
    values (bid, p_kind, nullif(p_ref, ''), nullif(p_country, ''), nullif(p_region, ''), nullif(left(p_city, 80), ''));
  end if;
end;
$$;

grant execute on function public.track_contact(uuid, text, text, text, text, text) to anon, authenticated;

-- Historial: es robot quien abrió 3 o más negocios distintos en 15 segundos desde
-- el mismo lugar. Es la única regla que se puede probar con los datos guardados.
-- Deshacer: update public.events set es_bot = false;
update public.events v
   set es_bot = true
 where v.kind = 'view'
   and (select count(distinct o.business_id)
          from public.events o
         where o.kind = 'view'
           and o.country is not distinct from v.country
           and o.region  is not distinct from v.region
           and o.created_at between v.created_at - interval '15 seconds'
                                and v.created_at + interval '15 seconds') >= 3;

-- Los agregados del pueblo tampoco cuentan robots.
create or replace function public.malinalco_pulse()
returns json language sql stable security definer set search_path to 'public'
as $function$
  with ev as (
    select e.created_at, b.category
    from public.events e
    join public.businesses b on b.id = e.business_id
    where e.kind = 'view' and not e.es_bot
      and e.created_at >= now() - interval '14 days'
  ),
  wk as (
    select
      count(*) filter (where created_at >= now() - interval '7 days')                                      as this_week,
      count(*) filter (where created_at <  now() - interval '7 days' and created_at >= now() - interval '14 days') as last_week
    from ev
  ),
  peak as (
    select
      extract(dow  from (created_at at time zone 'America/Mexico_City'))::int as dow,
      extract(hour from (created_at at time zone 'America/Mexico_City'))::int as hr,
      count(*) as n
    from ev
    where created_at >= now() - interval '7 days'
    group by 1, 2
    order by n desc
    limit 1
  ),
  topcat as (
    select category, count(*) as n
    from ev
    where created_at >= now() - interval '7 days' and category is not null and category <> ''
    group by 1
    order by n desc
    limit 1
  )
  select json_build_object(
    'this_week',    coalesce((select this_week from wk), 0),
    'last_week',    coalesce((select last_week from wk), 0),
    'peak_dow',     (select dow from peak),
    'peak_hour',    (select hr  from peak),
    'top_category', (select category from topcat),
    'businesses',   (select count(*) from public.businesses where is_active = true)
  );
$function$;

create or replace function public.hero_stats()
returns json language sql stable security definer set search_path to 'public'
as $function$
  -- Solo agregados del pueblo para la portada; nunca datos de un negocio.
  select json_build_object(
    'negocios', (select count(*) from businesses where is_active or grace_until > now()),
    'visitas_30d', (select count(*) from events where kind = 'view' and not es_bot and created_at > now() - interval '30 days'),
    'resenas', (select count(*) from reviews),
    'calificacion', (select round(avg(rating)::numeric, 1) from reviews)
  );
$function$;

create or replace function public.canales_benchmark(p_category text)
returns json language sql stable security definer set search_path to 'public'
as $function$
  with ev as (
    select public.canal_de_ref(e.ref) canal, e.kind, b.category, e.business_id
    from public.events e join public.businesses b on b.id = e.business_id
    where e.created_at >= now() - interval '30 days' and not e.es_bot
  )
  select json_build_object(
    'categoria', (select coalesce(json_object_agg(canal, n), '{}'::json) from (select canal, count(*) n from ev where kind='view' and category = p_category group by 1) x),
    'pueblo',    (select coalesce(json_object_agg(canal, n), '{}'::json) from (select canal, count(*) n from ev where kind='view' group by 1) y),
    'negocios_categoria', (select count(distinct business_id) from ev where category = p_category),
    'vistas_categoria', (select count(*) from ev where kind='view' and category = p_category),
    'contactos_categoria', (select count(*) from ev where kind<>'view' and category = p_category),
    'vistas_pueblo', (select count(*) from ev where kind='view'),
    'contactos_pueblo', (select count(*) from ev where kind<>'view')
  ) $function$;

commit;

notify pgrst, 'reload schema';
