-- Página propia donde se reserva (ej. https://www.canteraycalma.com/#departamentos).
-- Si existe, la ficha muestra "Reservar directo" como botón principal.
alter table public.businesses add column if not exists reserva_url text
  check (reserva_url is null or (reserva_url like 'https://%' and char_length(reserva_url) <= 300));
