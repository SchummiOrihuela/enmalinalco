-- Embudo de registro: en qué paso se atoran los negocios antes de pagar.
-- Los pasos se definen en src/lib/embudo.js; los escribe /api/embudo con service role.
-- Sin datos personales: `visitante` es un id aleatorio por navegador.

create table if not exists public.embudo (
  id         bigint generated always as identity primary key,
  visitante  uuid not null,
  paso       text not null,
  detalle    text,
  created_at timestamptz not null default now()
);
create index if not exists embudo_created_idx on public.embudo (created_at desc);

-- Nadie la lee ni escribe desde el navegador.
alter table public.embudo enable row level security;
revoke all on public.embudo from anon, authenticated;
grant select, insert on public.embudo to service_role;

-- Resumen: visitantes distintos por paso, sin los navegadores del equipo.
-- Uso: select * from public.embudo_resumen(30);
create or replace function public.embudo_resumen(p_dias int default 30)
returns table (orden int, paso text, detalle text, visitantes bigint)
language sql
stable
set search_path = public
as $$
  select array_position(array['interes','plan','login','enlace','enlace_fallido','panel',
                              'ficha','pago_inicio','pagado','duda','whatsapp'], e.paso),
         e.paso,
         case when e.paso in ('duda', 'whatsapp') then e.detalle end,
         count(distinct e.visitante)
    from public.embudo e
   where e.created_at >= now() - make_interval(days => p_dias)
     and e.paso <> 'interno'
     and not exists (select 1 from public.embudo i
                      where i.visitante = e.visitante and i.paso = 'interno')
   group by 1, 2, 3
   order by 1, 4 desc;
$$;
revoke execute on function public.embudo_resumen(int) from public, anon, authenticated;
grant execute on function public.embudo_resumen(int) to service_role;
