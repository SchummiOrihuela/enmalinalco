# Demanda por grupo (ventana `DemandaGiro.js`)

Qué es: en la portada, el dueño toca su grupo y ve lo que la gente tecleó en Google, cuándo, y cuántos clientes serían
con sólo el 1%. Datos en `src/lib/demanda.js` (`GRUPOS`). Enlace para ventas: `enmalinalco.com/?giro=<slug>`; acepta el slug
del grupo o el de una categoría del directorio que esté en `cats`.

Grupos (Schummi, 28-dic-2026: "lo que más solicita el turista"): Albercas y Palapas, Hospedaje, Restaurantes y bares,
Experiencias, Cultura y eventos, Mezcal, Salud. Son de esta ventana: las categorías del directorio no cambian.

## Cómo refrescar los datos (cada lunes; solo se tocan los datos de `src/lib/demanda.js`)
Google Search Console (`sc-domain:enmalinalco.com`, vía Composio), 4 semanas completas de **domingo a sábado**:

1. `total` y `dias`: dimensiones `[]` y `["date"]`, filtrando `page` con `includingRegex`:
   - balnearios: `balnearios-malinalco|categoria/balnearios`
   - comida: `10-restaurantes|donde-desayunar|categoria/restaurantes|categoria/bares`
   - experiencias: `que-hacer-malinalco|temazcal-|pesca-trucha|subida-cerro|trail-nocturno|categoria/ecoturismo|fin-de-semana|3-dias|48-horas|ruta-5-dias|con-familia|escapada-romantica`
   - cultura: `zona-arqueologica|convento-|casa-de-las-aguilas|categoria/cultura|posadas-|festival-cultural|dia-de-muertos|virgen-guadalupe` (sin Copil: es tarea escolar, no visita)
   - salud: `categoria/salud`
   - hospedaje, `propio`: `categoria/hospedaje|donde-hospedarte`
   - hospedaje, `total`/`dias`/`frases`: propiedad `sc-domain:canteraycalma.com`, filtrando `query` con
     `hotel|hosped|cabañ|aloj|dormir|airbnb|posada malin|glamping|renta`. La ventana dice que es la página de un hospedaje, no la nuestra.
   - mezcal: sin cifra (la única historia que lo toca es la de trucha y sus búsquedas son de trucha).
2. `horas`: dimensión `["hour"]` con `data_state: "hourly_all"`. Solo hay ~10 días hacia atrás. Viene en hora del
   Pacífico: convertir a la de Malinalco. Usar solo días completos.
3. `pico`: con lo mismo, las 4 horas seguidas con más apariciones en la última semana.
4. `tecleos`: `["query","hour"]`, misma conversión. Da la frase exacta con su día y hora.
5. `frases`: `["query"]` de todo el sitio, juntando variantes ("balneario malinalco" + "balnearios en malinalco").
6. `bing`: `BING_WEBMASTER_TOOLS_GET_SEARCH_PERFORMANCE` (`top_pages`), mismas regex.
7. `chatgpt`: visitas GA4 por `sessionSource` + página de entrada. Gemini y Claude: 0 hasta hoy (van fijos en `Donde`).
8. `google`: autocompletar de Google ("farmacia malinalco"…). No trae cantidad: nunca ponerle número.

## Reglas
- **Cada grupo muestra solo lo suyo.** Nunca rellenar con el total del pueblo (Schummi lo rechazó).
- Solo fuentes gratis: Schummi no quiso pagar volumen de Google Ads.
- NO combinar filtro por país con página o frase: Google recorta los datos (1,593 en vez de 5,958).
- Gráficas y cuenta del 1% solo con 100+ apariciones (`MINIMO`).
- Son apariciones, no personas. Lo único estimado son los posibles clientes, con el supuesto a la vista.
- "No te encontraron" solo sale si el grupo tiene 0 negocios (se cuenta en vivo).
- Nunca mostrar búsquedas con el nombre de un negocio ajeno, ni prometer aguas termales.
