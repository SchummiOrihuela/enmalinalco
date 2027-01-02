# enmalinalco — memoria del proyecto

App Next.js 16 (App Router, React 19) de **enmalinalco.com**: directorio de negocios de
Malinalco + historias SEO (`/historias`) + panel de autogestión para negocios (`/dashboard`,
marca de inteligencia "Ojo de Jaguar"). Dueño: Schummi (Emmanuel Ignacio Orihuela).
Meta de negocio: crecer reserva directa (canteraycalma.com) y llenar los 50 cupos Fundadores.

## Pagos — IMPORTANTE
- La pasarela es **Stripe** (modo live). El botón de planes llama a `/api/stripe/checkout`.
- **Lemon Squeezy fue ELIMINADO (nov 2026)** — nunca se usó en producción. No reintroducir
  esa ruta ni sus env (`LS_VARIANT_*`, `LEMONSQUEEZY_*`). Pendiente manual: quitar esas env
  de Vercel (el conector de Vercel aquí no borra env; se hace a mano en Settings).
- Planes / precios (MXN/mes): **Malinalli $99 · Cuāuhtli $249 · Ocēlōtl $449**.
- Cupón Fundadores: **30% × 3 meses** (`STRIPE_FOUNDER_COUPON`). Cuenta Stripe `acct_1TyxbQ3OUuxyN6zA` (EnMalinalco).
- Clientes Stripe se instancian con init perezoso (`getStripe()`), no al cargar el módulo,
  para que `next build` no requiera `STRIPE_SECRET_KEY`.

## Infra y datos
- **Supabase** proyecto `gxazwahgmxqjzulylmnd` (us-west-2). Contadores en tabla `businesses`;
  tabla `events` para Fase 2. Corte mensual vía cron `/api/cron/monthly-report` (día 1, protegido
  con `CRON_SECRET`), que llama a `snapshot_monthly_views`.
- **Seguridad DB**: las funciones `SECURITY DEFINER` privilegiadas `claim_founder_spot`,
  `snapshot_monthly_views` y `rls_auto_enable` tienen `EXECUTE` revocado a `anon`/`authenticated`
  (solo `service_role`). NO volver a exponerlas. Las de tracking público
  (`track_view`, `increment_business_view`, `founders_taken`, etc.) sí son públicas a propósito.
- `malinalco_pulse()` (nov 2026): `SECURITY DEFINER` pública a `anon`/`authenticated` PERO
  solo devuelve **agregados del pueblo** (nunca datos de un negocio). Alimenta "El Pulso de Malinalco".
- **GA4** property `553976108`. **Search Console** `sc-domain:enmalinalco.com`.
- Datos frescos se traen vía **Composio** (apps conectadas: google_analytics, google_search_console).

## Ojo de Jaguar — inteligencia (panel)
- Motor BI en `src/lib/insights.js` (funciones puras): salud de ficha, tasa de contacto,
  ranking, ROI, catálogo de ~60 recomendaciones por red con `test(ctx)`, lectura del
  consultor (reglas), alertas, meta del mes, y agregadores Fase 2 (serie, heatmap, atribución, geo).
- UI en `src/app/dashboard/InsightsDrawer.js`; se arma en `dashboard/page.js`.
- **Reporte "Mirador" (31-dic-2026, elegido por Schummi):** 4 pestañas (Hoy · Clientes · Dinero · Qué publicar), estilos en `mirador.css`, el ojo mide la salud
  de la ficha (`OjoVivo` de `EntradaOjo.js`). Sin emojis ni párrafos: `titularConsultor()` da la lectura en dos frases y `partirConsejo()` parte cada consejo en
  título y detalle ("Haz esto: por esta razón"; escribir así los nuevos). PDF y distinción viven en `reporteJaguar.js`. Las notas de abajo sobre tarjetas del drawer son historia.
- **Hora y mes, siempre de México:** `heatmap()` y `serieTiempo()` usan `America/Mexico_City` (Vercel corre en UTC; antes todo salía 6 h corrido). La franja pico son
  los bloques fijos de 3 h que se dibujan. `*_last_month` es el ACUMULADO al corte: nunca calcular con él un "% vs. mes pasado"; solo "sumaste N este mes".
- `tienePrecio()`: si la ficha ya enseña precio, ningún consejo le pide agregarlo.
- **ROI visible (nov 2026):** `roiEstimado` ya se renderiza en el panel (tarjeta "Tu
  mensualidad, en perspectiva", Cuāuhtli+ cuando hay contactos del mes) y en el PDF export.
  Antes se calculaba pero no se mostraba (solo salía en el correo mensual).
- **Entrada al Ojo de Jaguar (31-dic-2026, elegida por Schummi, "Mirada con placa"):** `dashboard/EntradaOjo.js`. Placa de oro con datos reales: acciones de la
  semana y hora pico (`heatmap().mejorCorto`; desde Cuāuhtli, con 10+ interacciones en 90 días y 3+ en la franja). Sin dato, no aparece.
- **Panel "Noche y oro" (31-dic-2026, elegido por Schummi):** `StatCards.js` (vistas en placa de oro, contactos en negro, seis en una fila en compu) y
  `LatidoFicha.js` (electro dorado, adorno sin datos). El correo de la sesión va bajo el logo; "Cancelar mi plan" sigue a la vista sobre los cuadros.
- **Oportunidad perdida (nov 2026):** `oportunidadPerdida()` en `insights.js` + tarjeta
  "Lo que se quedó en la mesa" (Cuāuhtli+). Encuadre de pérdida honesto y conservador
  (captura 1 de cada 10, piso de 10 visitas); también en el PDF export. No está en el correo aún.
- **El Pulso de Malinalco (nov 2026):** `src/app/dashboard/MalinalcoPulse.js` + rpc
  `malinalco_pulse()`. Índice de demanda del pueblo (cross-negocio), lo ven TODOS los tiers;
  arregla el "panel vacío" del arranque en frío. Hora en zona `America/Mexico_City`.
- Reparto por tier (nov 2026, **Fase 2 escalonada**): Malinalli (salud, tasa, vistas, Pulso
  **+ Tendencia** de Fase 2 como probada real); Cuāuhtli (+ consultor IA, ranking, ROI,
  oportunidad perdida, recos/red, alertas, meta, comparativa **+ heatmap "¿a qué hora?" y geo
  "¿de dónde vienen?"**); Ocēlōtl (+ **atribución** historias/eventos [la joya], export, correo).
  `fase2` se computa para TODOS los tiers en `page.js`; el drawer filtra las secciones por `tier`.
- **Export premium + Badge viral (nov 2026):** el PDF (`exportarReporte`, Ocēlōtl) ahora es
  COMPLETO (consultor, alertas, acciones, KPIs, ROI, oportunidad, meta, recos por red, Fase 2).
  El **badge compartible** (`compartirBadge`/`dibujarBadge`, TODOS los tiers) es un sello 4:5 @2×
  con **rangos élite** (`rangoBadge`): N.º 1 / Top 3 / Top 5 / Top 10 / "Entre los mejores" /
  "Recomendado" — NUNCA el número crudo (#7). Ranking existe desde Cuāuhtli; Malinalli luce
  "Recomendado/verificado". Botón "Compartir mi distinción" usa `navigator.share` (menú nativo)
  con descarga PNG de respaldo. El nivel de plan NO se imprime en el badge (es privado).
- **Ranking por desempeño del mes (nov 2026):** `rankingCategoria` ordena por vistas ganadas
  este mes (`view_count − views_last_month`), con histórico como desempate. Carrera ganable,
  no premia antigüedad. `page.js` trae `views_last_month` de los pares.
- **Nombres de lugar elegantes (nov 2026):** `lugarBonito()` mapea códigos crudos
  (CMX→Ciudad de México, MEX→Estado de México, MOR→Morelos, MX→México…) en `origenGeografico`.
- **Copy de tiers power-first (nov 2026, #82):** los 3 tiers reescritos con el PODER en el
  primer bullet (nunca "X fotos", que bajan al final) y el ángulo "nadie más en el pueblo lo tiene".
  Taglines: Malinalli "Tu lugar donde el visitante decide", Cuāuhtli "Que te elijan primero",
  Ocēlōtl "El referente del pueblo, con consultor incluido". Ocēlōtl cierra con **atención
  prioritaria** (se quitó "Top 3 en temporada": no escalaba con muchos clientes).
  El copy de los planes vive SOLO en `src/lib/plans.js` (dic 2026): el landing genera sus tarjetas desde `PLANS`.
  Al cambiarlo, revisa también a mano la FAQ del landing (visible + JSON-LD) y el modal `hiw`.
- **Landing ligero (dic 2026):** planes con 4–5 beneficios de un renglón, precio arriba ("3 meses, luego $X").
  Menú: Directorio · Mapa · Historias · ¿Cómo funciona? · Ingresar + Ojo de Jaguar + Registra (hamburguesa ≤1160 px). Sin marquee.
  En celular (≤768 px): sin latidos ni grano, historias en tarjeta horizontal y el duelo `#ojo-ejemplo` resumido
  (`.gj-mas` oculto; completo en `#m-jaguar`).
- **Eventos que se quitan solos (dic 2026):** `src/lib/eventosLanding.js`. Todo evento del landing va en `espacioEvento({hasta,
  evento, fijo})`: pasado `hasta` (hora de México) se muestra la tarjeta fija. Nunca pegar un evento suelto en el MARKUP.
- **Fiestas de `/historias` con fecha (29-dic-2026, pedido de Schummi):** campo `evento` en `articulos.js`, reglas en `src/lib/fiestas.js` (sustituye a
  `oculto`). Pasada la fecha la historia sale sola de listados, "Sigue leyendo", categorías y newsletter; su URL sigue viva. `{desde,hasta}` en MM-DD = anual,
  vuelve 60 días antes; `{hasta}` completo = una vez. Fiestas va al final del hub; sin fiestas vigentes sale "Próximamente" con las 3 fechas que siguen.
  Antes de octubre 2027: actualizar Día de Muertos (texto y `hasta`) y el "2026" del seoTitle de Posadas.
- **Puente de febrero (`puente-febrero-malinalco`, dic 2026):** URL sin año; cada diciembre actualizar fechas, textos y `evento.hasta`. Sirve a parejas,
  familias y grupos, y lleva a canteraycalma.com (`utm_campaign=puente_febrero`). Clima: de noche Malinalco ≈ CDMX; lo más cálido es el día. La zona
  arqueológica cierra los lunes. Precios "desde" válidos en el puente.
- **Cantera y Calma NO tiene alberca** (confirmado por Schummi, 29-dic-2026; tampoco chimenea en su web): se quitó de todas las historias. No volver a ponerlo.
- **Calendario de fiestas (`calendario-fiestas-malinalco`, dic 2026):** página viva, URL sin año. Comparte fechas con `CALENDARIO` de `fiestas.js`: cambiarlas juntas.
  Santa Mónica, Santa María y carnaval siguen por confirmar. San Sebastián no lleva historia propia: se enlaza la de canteraycalma.com.
- **Fotos del landing:** versiones ≤640 px en `public/img/landing/` con el MISMO nombre de archivo que la original
  (`fotoLanding()`). Al agregar una categoría con foto nueva, crea también su versión ahí (si falta, queda el color).

## Dashboard Mensual (artefacto Claude)
- Artefacto "enmalinalco . Dash Mensual", slug `aafdfa81-d09d-48d6-8ccf-f58cb62d76c9`.
- Tablero HTML de métricas: GA4 + Search Console + capa de negocio (Supabase/Stripe).
- Para refrescarlo: traer datos con Composio (GA4 RUN_REPORT/BATCH, Search Console
  SEARCH_ANALYTICS_QUERY) + Supabase, y editar los arrays de datos del artefacto.

## Flujo de desarrollo
- Rama de desarrollo: `claude/beautiful-galileo-raa23b`. PRs en draft contra `main`.
- Verificación: `npm run build` (necesita env; con dummies basta para validar) y `npx eslint`.
- `eslint-config-next` 16.4.x activa `react-hooks/purity`; `Date.now()` en handlers/cargadores
  async son falsos positivos y van con `// eslint-disable-next-line react-hooks/purity`.

## Documentos de estrategia (en `docs/`)
- `metricas-y-recomendaciones.md` — hoja de ruta del producto/BI (Fase 0/1/2).
- `estrategia-reels-y-crecimiento.md` — marketing: reels, pauta $250, venta de Ojo de Jaguar, tiers.
- `ojo-de-jaguar-auditoria-bi.md` — auditoría del motor BI + ideas (ROI visible, Pulso, etc.).

## Recomendaciones SEO ya ejecutadas (no repetir)
- Re-título de `balnearios-malinalco` y `como-llegar-malinalco` + enlaces internos a historias
  de diciembre (PR #68, nov 2026). Medir su CTR en diciembre; no re-titular de nuevo.
- **Copil re-titulado (dic 2026):** la consulta "copil" sola daba 387 impr / CTR 0.5% en nov.
  seoTitle → "Copil: quién fue y la leyenda del corazón que fundó México". Medir en enero; no re-tocar antes.
- **Chalma con enlaces internos (dic 2026):** desde Día de Muertos, Virgen de Guadalupe (calendario) y
  tips de Cómo llegar (antes pos ~11.7). Medir posición en enero.
- Oportunidad SEO aún sin trabajar: `zona-arqueologica` (676 impr, pos 8, CTR 1.3% en nov).
- **NO hay aguas termales en Malinalco** (confirmado por Schummi, 22-dic-2026): nunca prometerlas. Ese día se corrigió el título de
  `balnearios-malinalco` y de `/categoria/balnearios`; medir su CTR desde esa fecha.
- **Balnearios se llama "Albercas y Palapas" (28-dic-2026, pedido de Schummi: balnearios casi no hay):** nombre visible en todo el sitio. Las URLs
  `/categoria/balnearios` y `/historias/balnearios-malinalco` NO cambian, y la palabra "balnearios" se queda a propósito en los títulos de Google,
  la descripción, la FAQ y el buscador, porque así lo teclea la gente. "Balneario X" solo como nombre propio. Medir su CTR desde esta fecha.
- **Refuerzo de 6 historias (22-dic-2026, títulos SIN tocar salvo Balnearios):** cómo llegar, balnearios, zona arqueológica, Chalma, mejor época y
  10 restaurantes. Línea base 24-nov→21-dic (impr / CTR / pos): 1087/0.6%/7.3 · 908/1.9%/6.1 · 637/1.6%/7.2 · 595/0.7%/7.9 ·
  352/0.6%/5.8 · 348/0.6%/10.1. Horario y tarifa de la zona arqueológica: fuente INAH (10–17 h, $85/$155), repetidos en 5 historias
  y en `48-horas`: cambiarlos juntos cada enero. Bloque nuevo `tabla`. El sitemap usa `fechaActualizadoISO` en `lastmod`.
- Hallazgo nov 2026: Paid Social = 55% de sesiones con 12% de engagement (orgánico 62%); la pauta
  aterriza en el home. Recomendación pendiente (no es código): aterrizarla en historias.

## GEO (nov 2026)
- `/llms.txt` (`src/app/llms.txt/route.js`) se genera desde `ARTICULOS` + `CATEGORIAS`.
- `robots.js` permite explícitamente bots de IA (GPTBot, PerplexityBot, ClaudeBot, Google-Extended…).
- Entidad única en `src/lib/entidad.js` (Organization + Person autor + WebSite) → JSON-LD en `layout.js`
  y autor de cada historia. `SAME_AS` = Instagram oficial (dic 2026); agregar FB/Google Business solo cuando estén confirmados.
- Historias: caja "En corto" (campo opcional `resumen`, fallback `excerpt`) y `fechaActualizadoISO`
  → `dateModified` + "Actualizado" visible.

## Arranque del dueño y categorías (dic 2026, PR #87)
- **Guía de arranque** `dashboard/OnboardingChecklist.js`: 5 pasos (datos → WhatsApp+ubicación → fotos →
  horario → activar plan) + aviso "tu ficha aún no es visible" mientras `is_active` sea false.
  Anclas `#sec-negocio/#sec-contacto/#sec-fotos/#sec-horario/#planes`.
- **Plan elegido en la portada** viaja en `localStorage.em_plan_elegido` (+ `/login?plan=`). NO se pasa
  por `emailRedirectTo` (riesgo de romper el magic link si la URL no está en la allowlist de Supabase).
- **Slug** se genera solo del nombre (editable con "Cambiar"); errores de BD traducidos (`mensajeAmigable`).
- **Insignias públicas**: Cuāuhtli "Recomendado", Ocēlōtl "Destacado". El nombre del plan NUNCA es público.
- **Contadores del hero VIVOS** vía rpc pública `hero_stats()` (SECURITY DEFINER, solo agregados:
  negocios visibles, visitas `kind='view'` 30 días, nº reseñas y promedio). Visibles sin animación ni espera.
- Header del landing: fondo verde nítido también sobre el hero (antes se perdía en laptop).
- **Nunca títulos GRITADOS**: `src/lib/texto.js` (`nombreBonito`, `textoBonito`) se aplica al guardar
  (BusinessForm) y al mostrar (ficha, directorio). Solo actúa si el texto es >60% mayúsculas.
- **15 categorías** en `src/lib/categorias.js` (nuevas: Bares y mezcal, Bodas y eventos, Mercado y alimentos;
  renombradas con `alias`: Ecoturismo→Experiencias y tours, Ropa y Accesorios→Ropa y Calzado,
  Veterinarias→Mascotas, Balnearios→Albercas y Palapas). Los **slugs no cambian** al renombrar: usa SIEMPRE `slugDeCategoria(nombre)`,
  nunca `toSlug(b.category)`.
- Columna **`businesses.giro`** (texto ≤40, opcional): "Carnicería · Mercado y alimentos". Alimenta el buscador.
- Buscador: coincidencia exacta de sinónimo antes que la parcial ("barbería" no debe caer en "bar").

## Embudo y ficha (dic 2026, PR #88)
- Flujo ÚNICO en todo el sitio (hiw, login, FAQ, FAQ JSON-LD): correo → ficha (~10 min) → pago Stripe con
  −30% Fundadores → visible al confirmarse. Precio Fundadores con `precioFundador()`/`fmtPrecio()` de `plans.js`.
- Malinalli lleva insignia pública "Verificado". Cada plan declara `reporte` (Esencial/Pro/Total).
- Buscador de portada siempre va a `/directorio?q=`; el directorio cruza texto + `buscarCategoria` y nunca sale vacío.
- `/categoria/<slug inexistente>` → 308 a la categoría más parecida o `/directorio`.
- Ficha: mapa embebido, `businesses.precio_desde` (int MXN, fallback "desde $X" en descripción) + "Reservar por
  WhatsApp"; hospedaje muestra "Horario de recepción". El "hoy" de horarios usa `ahoraEnMalinalco()` (nunca `getDay()`).

## Diagnóstico del Jaguar (dic 2026)
- `diagnosticoJaguar()` en `insights.js`: hasta 4 diagnósticos problema → acción → impacto (fuga por red vs.
  categoría, hora pico con horario cerrado / tasa vs. categoría, historia que más trae, distancia al de arriba en
  ranking). Cada regla exige mínimo de datos (≥10–15 vistas en 30 días); si no, no opina.
- Origen externo: la ficha guarda `ref` `red:facebook|instagram|whatsapp|tiktok|x` o `buscador:google|otro`
  (Referer o `utm_source`, `refDeOrigen()`), solo si no vino `?ref` interno.
- rpc `canales_benchmark(p_category)` SECURITY DEFINER, solo `authenticated`/`service_role` (NO anon); solo
  agregados por canal de 30 días. `canal_de_ref()` espeja `canalDeRef()`.
- UI: tarjeta "Diagnóstico del Jaguar" en el drawer (Malinalli ve 1 + candado; Cuāuhtli+ todos) y en el PDF.
- **Publicación lista** (`postPorRed`, `enlaceFicha`): cada diagnóstico trae texto para copiar/compartir con enlace
  `?utm_source=<red>` (así la visita se atribuye sola).
- **¿Funcionó?** tabla `diagnostico_seguimiento` (RLS dueño): al mostrarse un diagnóstico se guarda su línea base
  (`metrica`: `share:<canal>`, `tasa`, `hist_sem`, `vistas_sem`); a los 7 días `seguimientoJaguar()` mide la misma
  métrica desde esa fecha; a los 28 días se cierra con `valor_final`. Uno abierto por (negocio, red).
- **Correo mensual Ocēlōtl**: incluye "Lo que ya lograste" + Diagnóstico del Jaguar con la publicación lista.
- **OJO permisos (dic 2026):** RLS no basta: una tabla nueva necesita además `GRANT` al rol. `events` no tenía
  `SELECT` para `authenticated` → todo Fase 2 (tendencia, heatmap, geo, atribución) y el diagnóstico salían
  vacíos. Ya corregido (`grant select on events to authenticated`; `diagnostico_seguimiento`: select/insert/update).
  Al crear tablas, verifica con `set local role authenticated` + `request.jwt.claims` antes de dar por bueno.
- **Robots fuera (dic 2026):** `src/lib/bots.js` (`esBot`) — la ficha no registra `track_view` ni `/api/track-contact`
  cuenta clics de buscadores, previsualizadores (facebookexternalhit, WhatsApp), monitores ni navegadores
  automatizados. Conservador: ante la duda, se cuenta (no filtrar navegadores internos de IG/FB/Pinterest).
- Atribución con nombres legibles (`nombreOrigen`: título real de la historia, "Tu categoría…", "Facebook", "Google").
  Geo: fuera de México se muestra el país; en México, el estado.
- **PDF (`exportarReporte`):** portada verde/oro; `blk()` agrupa título+contenido (`section.junto` no se parte;
  `section.largo` se parte solo entre `.item`). Nunca `break-before:page` forzado ni `break-inside:avoid` en
  contenedores grandes (causaba hojas medio vacías). `@page{margin:14mm 0;background:#F6F0E0}` → sin franjas blancas.
- Los contactos (`track_contact`) suben contador y evento en la misma transacción: si hay contador sin evento,
  es anterior al 12-nov-2026 (inicio de `events`), no un fallo.
- **Drawer:** los botones flotantes (✕ cerrar, ↑ subir) viven FUERA de la capa con `backdropFilter`/scroll; dentro de
  ella `position:fixed` se desplaza con el contenido. Tendencia marca los 3 días pico ("Jue 20 nov · N vistas").
- **PDF sin encabezado/pie del navegador:** `@page{margin:0}` + `.cuerpo` con `box-decoration-break:clone` y padding
  14 mm (el aire se repite en cada hoja). Nota final en gris muy tenue.
- **Landing `#ojo-ejemplo` (dic 2026):** duelo "Google vs. Ojo de Jaguar" (clases `.gj-*`): izquierda gris estilo
  Google (números sueltos + "✕ no te dice qué hacer"), derecha Jaguar con $ posibles / en la mesa, Tendencia con 3 picos,
  mapa de horas, diagnóstico por red con **publicación lista** y "¡Funcionó!". Todo con números de muestra y etiqueta visible.
- **Ojo de Jaguar flotante (dic 2026):** píldora dorada `.ojpill` en el header (+ menú móvil + "Mira lo que verías" en el
  hero) con `data-oj-open` → ventana `#m-jaguar` que CLONA el duelo `#ojo-ejemplo .gj` (una sola fuente de verdad).
  `html{overflow-x:clip}`: el `.mnav` cerrado (translateX) ensanchaba la página en celular (414 en vez de 390).

## Galería de la ficha y pulido (dic 2026)
- `PhotoGallery.js`: mosaico 1 grande + 4 en escritorio (botón "Ver las N fotos"), carrusel scroll-snap en
  celular (≤720 px) con contador, visor a pantalla completa con swipe. La portada = foto ★ Principal (sort_order 0).
- El flujo se cuenta SIEMPRE en 4 pasos (correo → ficha → pago → visible); Ojo de Jaguar va como "Y después".
- Ejemplo del duelo `#ojo-ejemplo` enlaza a `/negocio/papeleria-labugambilia` (slug real; verifica con curl si cambia).

## Blindaje de pagos (dic 2026)
- `src/lib/paymentsHealth.js` (`runPaymentsHealth`): env, cuenta Stripe (charges/payouts), 3 precios vs `plans.js`,
  cupón Fundadores, Supabase; en modo `deep` además webhook habilitado con eventos `WEBHOOK_EVENTS`, entregas
  fallidas 72 h y un checkout REAL que se expira al instante (`metadata.healthcheck=1`).
- **Revisión diaria (30-dic-2026, pedido de Schummi):** el mismo cron corre también `runWebHealth()` (`src/lib/webHealth.js`): páginas principales, cada
  ficha visible con su `wa.me/52…` leído del HTML publicado (sin usar `enlaceWhatsApp()`, para no heredar su error), ingreso y base de datos. Un solo
  correo, solo si algo falla. Semáforo público `/api/health/web`. `.github/workflows/vigilante.yml` consulta los dos semáforos desde fuera de Vercel.
- Cron diario `/api/cron/payments-health` (14:00 UTC = 8 am CDMX, `CRON_SECRET`): si falla, correo al dueño vía Resend.
- Semáforo público `/api/health/pagos` (200/503, sin detalles, caché 10 min) para UptimeRobot/Better Stack.
- Webhook maneja `invoice.payment_failed` → correo "Cobro rechazado" con link de la factura. El endpoint de Stripe
  (`we_1Tz5Xv3OUuxyN6zABtBvIMWi`, URL `enmalinalco.vercel.app`) debe tener ese evento; si no, el cron alerta.
- **Checkout compartido (dic 2026):** `src/lib/checkoutParams.js` (`buildCheckoutParams`) arma la sesión para el botón
  y para el chequeo diario. NUNCA agregar `payment_method_types` (API endive 2026-09-30 → 400); usar
  `allowed_payment_method_types` si hiciera falta. `stripe` fijado EXACTO en 22.4.0 (API `2026-07-29.dahlia`):
  subir de versión a propósito y probando, no por accidente.

## WhatsApp de dudas y embudo de registro (dic 2026)
- `DudasWhatsApp.js` (montado en `layout.js`, solo `/` y `/login`): 5 dudas + botón a WhatsApp con mensaje listo. Número en
  `src/lib/contacto.js` (`WHATSAPP_REGISTRO`; vacío = correo). Va a la izquierda porque a la derecha vive "Volver arriba".
- **Embudo** `src/lib/embudo.js` (`registrarPaso`) → `/api/embudo` (service role) → tabla `embudo` (`supabase/sql/embudo.sql`) + GA4
  `registro_<paso>`. Resumen: `select * from embudo_resumen(30)`. Comparar visitantes por paso, no personas: el enlace del correo
  puede abrirse en otro navegador. Al abrir `/dashboard`, el equipo (`OWNER_EMAILS`) queda excluido en ese navegador.
- `/auth/callback` con enlace vencido/usado/otro navegador → `/login?enlace=fallido` con aviso (antes regresaba sin explicar nada).

## Pago anual y cancelación desde el panel (dic 2026)
- Anual = 10 meses: **$990 / $2,490 / $4,490** (`priceAnual` en `plans.js`). **No se suma con Fundadores** ni aparta cupo.
  Precios de Stripe por `lookup_key` `<plan>_anual` (sin env nuevas), sobre los mismos 3 productos.
- `src/lib/suscripcion.js` = única puerta a la suscripción (precio, portal, vigente). La vigente se busca en Stripe por
  `metadata.businessId`; no se guarda en Supabase.
- **Cancelar/cambiar tarjeta/reactivar**: `MiSuscripcion.js` → `/api/stripe/suscripcion` → portal de Stripe. La configuración del
  portal se reconoce por `metadata.uso=panel`: baja al final del periodo, con motivo; bajar de plan aplica al terminar lo pagado.
- **Quien ya paga nunca pasa por un checkout nuevo** (le cobraría dos): `/api/stripe/checkout` lo manda al portal a confirmar el cambio.
- Webhook `customer.subscription.updated`: sincroniza `plan` si cambió el precio y avisa al dueño de la baja y su motivo. La ficha solo
  se apaga con `customer.subscription.deleted` + `DIAS_GRACIA` (7).
- Texto legal junto al botón de pagar en `checkoutParams.js` (LFPC art. 76 Bis VIII y IX, DOF 12-dic-2025: informar cobro recurrente,
  avisar 5 días naturales antes de renovar y permitir cancelar). El aviso previo lo manda Stripe: Settings → Billing → "Send emails about
  upcoming renewals", con 7 días o más.
- Los textos de cancelación viven en: landing (`.b2b-baja`, `#hiw`, FAQ visible + JSON-LD, términos), `DudasWhatsApp.js` y `MiSuscripcion.js`.
- "No se suma con Fundadores" se dice SOLO en la FAQ (y el aviso del checkout), no junto a los planes. En el panel, "Cancelas cuando quieras" y el
  botón salen solo si hay suscripción en Stripe; sin ella (negocio activo sin cobro en línea) se dice que no hay nada que cancelar. "Mi suscripción" en la barra → `#planes`.

- **Gracia de 7 días (dic 2026):** depende de DOS cosas que deben coincidir: `applyVisible()` y las políticas RLS (`supabase/sql/gracia_visible.sql`).
  `suscripcionDe()` une la búsqueda de Stripe con la lista de la última hora, porque la búsqueda tarda en ver un pago nuevo.

## Ciudad de la visita y freno a robots (dic 2026)
- `events.city` (cabecera `x-vercel-ip-city`, leída con `geoDeCabeceras()`). "¿De dónde vienen?" muestra "Toluca" si es México y
  "Dallas - Estados Unidos" si es de fuera (`lugarDeVisita()`). Lo anterior al cambio no tiene ciudad: sale estado o país hasta
  juntar 10 visitas con ciudad; de ahí en adelante solo se usan las que la tienen.
- **La vista ya no se cuenta al servir la página**: la cuenta `ContarVista.js` → `/api/track-view` al primer gesto o a los 5 s a la vista.
  NUNCA filtrar por país: hay visitantes internacionales reales (Schummi, 22-dic-2026).
- `events.es_bot`: historial marcado (3+ negocios en 15 s desde el mismo lugar), no borrado. Toda consulta nueva a `events` lleva
  `es_bot = false`. `view_count` no se recalculó. Comparar vistas de antes y después de esta fecha con cuidado: bajan por menos robots.
- **Cancelar a la vista (dic 2026, pedido de Schummi):** `BotonCancelar.js` arriba (junto al nombre del negocio) y al final del panel, además de la tarjeta
  de `MiSuscripcion`. Los tres comparten una consulta (`useSuscripcion.js`) y van directo a la baja en Stripe. No esconderlo.

## Correo de acceso: botón + código (dic 2026)
- Plantillas en `supabase/email-templates/` (`magic-link.html` y `confirm-signup.html`): se pegan A MANO en Supabase → Authentication →
  Emails, con el asunto que trae su comentario. Cambiarlas en el repo no cambia lo que recibe el cliente. Las dos llevan el mismo diseño.
- El botón va a `/auth/entrar?token_hash=…` y sirve en cualquier navegador; el código (`{{ .Token }}`) se escribe en `/login`. El GET de
  `/auth/entrar` NUNCA verifica (los filtros de Outlook abren los enlaces y lo gastarían): solo el POST. Es HTML propio para que el token no llegue a GA.
- `/auth/callback` sigue vivo para los correos con el enlace anterior. La portada manda a `/login?paso=codigo` tras pedir el acceso.
- Correos con fondo blanco/neutro y ancho fluido (`max-width`): los cremas se ven sucios en modo oscuro de Outlook.
- `/login` usa los verdes de la ventana "Ingresar" de la portada (pedido de Schummi): `TEMA` en `login/page.js` pisa las variables de
  `globals.css` solo ahí. Si cambian los de la portada (`[data-theme=dark]` en `page.js`), cambiar también `TEMA`.
- Tailwind quita los números de `<ol>`: las listas de pasos dibujan su propio número.

## Demanda por giro (dic 2026)
- 7 grupos por lo que más busca el turista (`GRUPOS`), cada uno SOLO con sus datos, sin total del pueblo; no son las categorías del directorio. Sin dato se dice; nunca pagar por datos.
- Sección `#demanda` (arriba de los planes) + ventana `DemandaGiro.js` con búsquedas REALES de Google/Bing. Datos fijos en `src/lib/demanda.js`,
  se refrescan cada lunes con una tarea programada de Claude (Schummi, 29-dic-2026): receta y reglas en `docs/demanda-por-giro.md`. Enlace directo para ventas: `/?giro=<slug>`.
- La portada (`MARKUP`) va en un componente `memo`: `Home` ahora tiene estado y sin eso React repintaría el HTML que el script modifica.
- Paso `demanda` del embudo (detalle = giro). `embudo_resumen` lo lista al final y sin detalle; para verlo por giro, consultar la tabla.

## Varios negocios por cuenta (dic 2026, pedido de Schummi)
- Un mismo correo administra varios negocios, cada uno con su plan, su cobro y su baja. `/dashboard?negocio=<id>` elige; `?negocio=nuevo` da de alta otro.
  NUNCA `maybeSingle()` por `owner_id`. Selector: `SelectorNegocio.js`. Checkout y portal de Stripe regresan con `?negocio=`.
- Ficha no publicada: su dueño la ve en `/negocio/<slug>` con aviso; los demás reciben 404.
- Cuentas de `OWNER_EMAILS`: publican sin pagar con `/api/negocio/publicar` (Ocēlōtl). No tocan Stripe ni apartan cupo Fundador.
- `businesses.reserva_url` (sin campo en el panel): si existe, bajo el botón de WhatsApp sale el enlace discreto "Conoce más en <sitio>" con UTM
  `ficha_<slug>` y evento GA4 `reserva_directa_click`. Un SOLO botón de reserva por ficha (Schummi, 29-dic-2026): no volver a poner dos.
- Permisos por columna (`businesses_permisos_columnas.sql`): el cliente no escribe plan, visibilidad ni contadores. Un campo nuevo editable en el panel necesita su `GRANT`.
- **WhatsApp de la ficha:** SIEMPRE con `enlaceWhatsApp()` (`src/lib/contacto.js`), que agrega el 52. Hasta el 30-dic-2026 los enlaces salían sin
  lada de país (10 dígitos) y el mensaje no llegaba al negocio: los `whatsapp_clicks` anteriores son toques, no contactos.

## Preguntas frecuentes por ficha (dic 2026, pedido de Schummi)
- `businesses.faq` (jsonb `[{p,r}]`, máx. 10; `supabase/sql/businesses_faq.sql`). Leer SIEMPRE con `leerFaq()` (`src/lib/faq.js`). El dueño las escribe en el panel
  (`FaqForm.js`, `#sec-preguntas`) con sugerencias por giro; el ejemplo sale en gris y nunca se guarda solo.
- En la ficha: botón bajo el precio + ventana (`PreguntasFicha.js`, `<dialog>`). Sin preguntas, no hay botón. Evento GA4 `preguntas_abiertas`. JSON-LD `FAQPage`.
- En la ficha, todo JSON-LD pasa por `jsonLd()`: escapa `<` porque los textos los escribe el dueño.

## Fotos: cada quien en su carpeta (30-dic-2026, pedido de Schummi)
- Storage `business-photos`: la ruta es `<id del negocio>/<archivo>` y las políticas solo dejan subir o borrar en negocios propios, visibles o no
  (`supabase/sql/fotos_carpeta_propia.sql`, ya aplicado). Si cambia la ruta en `PhotosForm.js`, cambia también la política.
- **Varias a la vez y orden arrastrando (30-dic-2026, pedido de Schummi):** suben de una en una en el orden elegido; si una falla, las demás siguen y al final se dice cuál y por qué.
  Las de más de 2 MB se reducen en el navegador (`src/lib/prepararFoto.js`); el cubo sigue rechazando >2 MB. Arrastre con `@dnd-kit` (en celular, mantener presionada);
  las flechas y ★ se quedan para teclado. `ordenar()` guarda en fila y solo lo que cambió.

## Ubicación desde el enlace de Google Maps (31-dic-2026)
- `coordsFromText()` lee el punto de la URL; `enZonaMalinalco()` (`src/lib/geo.js`) rechaza lo que caiga fuera de la zona, en el panel y en `/mapa`.
  Sin punto en la URL, el HTML de Google trae el centro según la IP de NUESTRO servidor (así Casa Marne 13 salió en Virginia): nunca aceptarlo sin validar.

## Resumen mensual Ocēlōtl (31-dic-2026)
- Cron `/api/cron/monthly-report`, día 1 (~3:30 am México): un correo por ficha al correo de la cuenta dueña y luego el corte mensual. Nombra el mes que cerró.
- El corte no corrió de octubre a diciembre: la API de Supabase carga `safeupdate` y rechaza `UPDATE`/`DELETE` sin `WHERE`, también dentro de funciones. Toda función
  llamada por la API lleva `WHERE`. SQL en `supabase/sql/corte_mensual.sql`.
- El SDK de Resend NO lanza errores: los devuelve en `error`. Revisarlo siempre. Si algo del resumen falla, llega aviso a soporte@ (`fallaResumenEmail`).
- **Números claros (1-ene-2027, pedido de Schummi):** en el correo y el PDF todo número dice de cuándo es (mes o total). El dinero sale de `valorEnClaro()`: clientes ENTEROS
  (contactos → clientes → pesos); si no suma ni un cliente, no se da total del mes. No comparar con el precio del plan. El nombre del mes sale de `mesCerrado()`.
- **Iconos "Noche y oro" (1-ene-2027, elegidos por Schummi):** correo y PDF sin emojis; `filaIcono()` / `nombreIcono()` en `src/lib/iconosOro.js`. Son PNG en
  `public/img/iconos-oro/` (Gmail y Outlook no muestran SVG) y salen de `node scripts/iconos-oro.mjs`. Un aviso u origen nuevo con emoji nuevo va también en `DE_EMOJI`.

## Formularios del panel en "Vitrina" (31-dic-2026, elegido por Schummi)
- Cada sección donde el dueño llena su ficha va en `dashboard/Vitrina.js` (encabezado con medallón + `<Placa>` de oro con el botón de guardar). Los colores
  viven en `vitrina.css`: `.vt` redefine `--ink/--parch/--surf…` en oscuro, así que adentro nunca poner textos oscuros fijos.
- `VistaPrevia.js`: resumen de la ficha que cambia al escribir; precio con `precioFicha()` (`texto.js`), el mismo de la ficha pública. Foto y horario se
  actualizan al guardar (`router.refresh()`).
- Horarios en barras: lógica pura en `src/lib/horarioBarra.js`. Lunes primero en pantalla; `day_of_week` sigue siendo 0 = domingo.

## Mapa "Brújula" (31-dic-2026, elegido por Schummi)
- `/mapa`: `Brujula.js` (buscador, filtros, lista y detalle; su HTML sí sale del servidor) + `MapView.js` (solo Leaflet, `ssr:false`). Reglas puras en
  `src/lib/mapaPuntos.js`: a qué filtro va cada categoría, búsqueda que nunca sale vacía, agrupación y qué nombres caben.
- Puntos a menos de 34 px se juntan en uno con contador que abre su lista: Cantera, Calma y Magia comparten coordenada y antes solo una se podía tocar.
- Celular: el mapa queda `sticky` y la lista sube encima con el scroll normal. `--pico` (brujula.css) y `PICO` (MapView.js) son el mismo número: cambiarlos juntos.
- Miniaturas: lugares en `public/img/mapa/` (`<id>-m.webp` y `<id>.webp`, con `foto: true` en `lugares.js`; solo fotos de ese lugar); negocios con `miniatura()`
  (`/_next/image`). Un dominio de fotos nuevo va en `next.config.mjs` y en `HOSTS` de `miniatura.js`.
- Los puntos palpitan (pedido de Schummi, 31-dic-2026): `bjLate` en brujula.css, cada uno con su retraso `--d`. Solo `transform`/`opacity`; se apaga con "reducir movimiento".
- "Cómo llegar" de un negocio suma a su contador `maps` con origen `mapa`. En hospedaje el horario se lee como "Recepción", sin punto rojo.
