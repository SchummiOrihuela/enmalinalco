-- Preguntas frecuentes de cada ficha: [{"p": "pregunta", "r": "respuesta"}, …].
-- Las escribe el dueño desde su panel; límites y lectura en src/lib/faq.js.
alter table public.businesses add column if not exists faq jsonb not null default '[]'::jsonb
  check (jsonb_typeof(faq) = 'array' and jsonb_array_length(faq) <= 10 and octet_length(faq::text) <= 30000);
-- Solo esta columna: plan, visibilidad y contadores siguen cerrados (businesses_permisos_columnas.sql).
grant update (faq) on public.businesses to authenticated;
