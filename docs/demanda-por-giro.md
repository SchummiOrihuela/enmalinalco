# Demanda por giro (ventana `DemandaGiro.js`)

Qué es: en la portada, el dueño toca su giro y ve lo que la gente tecleó en Google/Bing, cuándo, y una estimación
de clientes posibles. Datos en `src/lib/demanda.js`. Enlace directo para ventas: `enmalinalco.com/?giro=<slug>`.

## Cómo refrescar los datos (mensual, con el Dashboard)
Google Search Console (`sc-domain:enmalinalco.com`, vía Composio), 4 semanas completas de **domingo a sábado**:

1. `total` y `dias`: dimensiones `[]` y `["date"]`, filtrando `page` con `includingRegex`:
   - balnearios: `balnearios-malinalco|categoria/balnearios`
   - restaurantes: `10-restaurantes|donde-desayunar|categoria/restaurantes`
   - ecoturismo: `que-hacer-malinalco|temazcal-|pesca-trucha|subida-cerro|trail-nocturno|categoria/ecoturismo`
   - cultura: `zona-arqueologica|convento-|casa-de-las-aguilas|categoria/cultura` (sin Copil: es tarea escolar, no visita)
   - pueblo: sin filtro. Temas extra: `como-llegar|/mapa` y `chalma-desde`.
2. `horas`: dimensión `["hour"]` con `data_state: "hourly_all"`. Solo hay ~10 días hacia atrás. Viene en hora del
   Pacífico: convertir a la de Malinalco. Usar solo días completos.
3. `tecleos`: `["query","hour"]`, misma conversión. Da la frase exacta con su día y hora.
4. `frases`: `["query"]` de todo el sitio, juntando variantes ("balneario malinalco" + "balnearios en malinalco").
5. Bing: `BING_WEBMASTER_TOOLS_GET_SEARCH_PERFORMANCE` (`daily_totals`, `top_queries`).

## Reglas
- NO combinar filtro por país con página o frase: Google recorta los datos (1,593 en vez de 5,958).
- Un giro entra a `GIROS` solo con 300+ apariciones; si no, la ventana lo dice y muestra las del pueblo, sin estimar clientes.
- Son apariciones, no personas. Lo único estimado son los posibles clientes, con el supuesto a la vista.
- Nunca mostrar búsquedas con el nombre de un negocio ajeno, ni prometer aguas termales.
