-- El cliente con sesión solo puede escribir los datos de su ficha. Plan, visibilidad,
-- Fundador y contadores los escribe únicamente el servidor (service_role) o las
-- funciones SECURITY DEFINER. Antes RLS revisaba el dueño pero no la columna: con
-- la API se podía activar una ficha sin pagar.
-- Si agregas un campo editable al panel, agrégalo también aquí.
revoke insert, update, truncate on public.businesses from anon, authenticated;
grant insert (owner_id, name, slug, category, description, giro, precio_desde)
  on public.businesses to authenticated;
grant update (owner_id, name, slug, category, description, giro, precio_desde,
              address, whatsapp, instagram, facebook, maps_url, lat, lng, meta_contactos, faq)
  on public.businesses to authenticated;
