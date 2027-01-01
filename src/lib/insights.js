// Fase 1 de "Métricas y Recomendaciones de Valor" (ver docs/).
// Inteligencia derivada de los CONTADORES ACTUALES del negocio. Sin columnas
// nuevas ni tabla de eventos: todo sale de view_count y los *_clicks (+ su corte
// _last_month) que ya guarda la tabla businesses, más la completitud de la ficha.
//
// Funciones puras, sin dependencias de red ni de React, para poder usarlas tanto
// en el panel (dashboard) como en el reporte mensual por correo.

import { PLANS, DEFAULT_PLAN } from './plans'
import { CATEGORIA_POR_SLUG } from './categorias'

// Crecimiento del mes = total acumulado − corte del inicio de mes.
export const delta = (total, last) =>
  last === null || last === undefined ? 0 : (total || 0) - (last || 0)

// ── Ticket y cierre sugeridos por categoría (para estimar el ROI) ───────────
// Valores conservadores y editables. La clave es el `nombre` de la categoría
// (business.category se guarda EXACTO como el nombre). Si no hay match, usa el
// default. No se vende humo: todo se presenta como "estimado / potencial".
export const TICKET_SUGERIDO = {
  Restaurantes: 350,
  Hospedaje: 1400,
  Ecoturismo: 450,
  Salud: 500,
  'Belleza y Bienestar': 400,
  'Tiendas y Artesanías': 300,
  Servicios: 600,
}
export const TICKET_DEFAULT = 350

export const CIERRE_SUGERIDO = {
  Hospedaje: 0.12,
  Salud: 0.3,
  Servicios: 0.18,
}
export const CIERRE_DEFAULT = 0.25

const precioPlan = (plan) => PLANS[plan]?.price ?? PLANS[DEFAULT_PLAN].price

// ── 1) Tasa de contacto (conversión de la ficha) ────────────────────────────
// De cada 100 que te ven, cuántos te buscan (WhatsApp + llamada + ruta).
export function tasaContacto(b) {
  const vistas = b.view_count || 0
  const contactos = (b.whatsapp_clicks || 0) + (b.phone_clicks || 0) + (b.maps_clicks || 0)
  const pct = vistas > 0 ? Math.round((contactos / vistas) * 100) : null
  return { vistas, contactos, pct }
}

// Contactos directos del MES (los que mueven la venta: no cuenta IG/FB).
export function contactosMes(b) {
  return (
    delta(b.whatsapp_clicks, b.whatsapp_clicks_last_month) +
    delta(b.phone_clicks, b.phone_clicks_last_month) +
    delta(b.maps_clicks, b.maps_clicks_last_month)
  )
}

// ── 2) Salud de la ficha (0–100) ────────────────────────────────────────────
// Qué tan completa está. Pondera lo que de verdad convierte. Devuelve el score
// y la lista de pendientes accionables.
export function saludFicha({ business, photos = [], hoursCount = 0, maxPhotos }) {
  const max = maxPhotos || PLANS[business.plan]?.maxPhotos || PLANS[DEFAULT_PLAN].maxPhotos
  const nFotos = photos.length || 0
  const faltantes = []
  let score = 0

  // Fotos (30): proporcional al máximo del plan.
  const fotoRatio = max > 0 ? Math.min(1, nFotos / max) : 0
  score += Math.round(30 * fotoRatio)
  if (nFotos < max) faltantes.push(`${max - nFotos} ${max - nFotos === 1 ? 'foto' : 'fotos'} más (vas ${nFotos}/${max})`)

  // Descripción (12).
  if (business.description && business.description.trim().length >= 40) score += 12
  else faltantes.push('una descripción con gancho (mín. 40 caracteres)')

  // WhatsApp (16): el canal de venta.
  if (business.whatsapp) score += 16
  else faltantes.push('tu WhatsApp')

  // Ubicación / mapa (12).
  if (business.maps_url || (business.lat != null && business.lng != null)) score += 12
  else faltantes.push('tu ubicación en el mapa')

  // Dirección legible (6).
  if (business.address && business.address.trim()) score += 6
  else faltantes.push('tu dirección')

  // Horarios (10).
  if (hoursCount > 0) score += 10
  else faltantes.push('tus horarios')

  // Redes sociales (14 = 7 + 7).
  if (business.instagram) score += 7
  else faltantes.push('tu Instagram')
  if (business.facebook) score += 7
  else faltantes.push('tu Facebook')

  score = Math.max(0, Math.min(100, score))
  const nivel = score >= 85 ? 'excelente' : score >= 60 ? 'buena' : 'por mejorar'
  return { score, nivel, faltantes, nFotos, maxFotos: max }
}

// ── 3) Ranking dentro de la categoría ───────────────────────────────────────
// peers: arreglo de { view_count } de los negocios activos de la misma categoría
// (INCLUYENDO al propio). Devuelve posición (1 = primero) y total.
// Ranking por DESEMPEÑO DEL MES: cuenta las vistas ganadas este mes
// (view_count − views_last_month), con las vistas históricas como desempate.
// Así es una carrera mensual, ganable y reseteable — no premia la antigüedad.
// peers: arreglo de { view_count, views_last_month } de la categoría (incluido el propio).
export function rankingCategoria(peers, myMonthly, myLifetime = 0) {
  if (!Array.isArray(peers) || peers.length < 2) return null
  const mesDe = (p) => Math.max(0, (p.view_count || 0) - (p.views_last_month || 0))
  const score = (m, l) => m * 1e9 + (l || 0)
  const mine = score(Math.max(0, myMonthly || 0), myLifetime)
  const porEncima = peers.filter((p) => score(mesDe(p), p.view_count || 0) > mine).length
  return { pos: porEncima + 1, n: peers.length }
}

// ── 4) Calculadora de valor / ROI ───────────────────────────────────────────
// Convierte los contactos del mes en pesos potenciales y los pone contra el
// precio del plan. Todo "estimado": defaults conservadores y transparentes.
export function roiEstimado(business, { ticket, cierre } = {}) {
  const cat = business.category
  const t = ticket ?? TICKET_SUGERIDO[cat] ?? TICKET_DEFAULT
  const c = cierre ?? CIERRE_SUGERIDO[cat] ?? CIERRE_DEFAULT
  const contactos = contactosMes(business)
  const ventas = contactos * c
  const ingreso = Math.round(ventas * t)
  const precio = precioPlan(business.plan)
  const retorno = precio > 0 ? ingreso / precio : 0
  return {
    contactos,
    ticket: t,
    cierre: c,
    cierreTexto: `1 de cada ${Math.max(1, Math.round(1 / c))}`,
    ingreso,
    precio,
    retorno: Math.round(retorno * 10) / 10,
  }
}

// Contactos → clientes → pesos, para el correo mensual y el PDF. Siempre clientes ENTEROS, para que
// la cuenta cierre a la vista (2 × $350 = $700) y nunca salga "$88" con una venta de $350.
// Si no alcanza ni para un cliente, no se da un monto del mes: se dice cuánto vale una venta.
export function valorEnClaro({ contactos, ticket, cierre }) {
  if (!(contactos > 0)) return null
  const de = Math.max(1, Math.round(1 / cierre))
  const clientes = Math.floor(contactos / de)
  const nota = `Es una estimación, no ventas registradas. Suponemos que compra 1 de cada ${de} contactos y que cada compra es de ${pesos(ticket)}. Cuenta como contacto quien tocó WhatsApp, llamar o cómo llegar.`
  const tuviste = `Tuviste ${contactos} ${contactos === 1 ? 'contacto' : 'contactos'}`
  if (clientes < 1) {
    return {
      clientes, ingreso: 0, nota,
      titulo: `Cada cliente nuevo: cerca de ${pesos(ticket)}`,
      texto: `${tuviste}. Calculamos 1 cliente por cada ${de} contactos, así que aún es pronto para estimar un total del mes. ${contactos === 1 ? 'Si esa persona te compra' : 'Si uno de ellos te compra'}, sería una venta de cerca de ${pesos(ticket)}.`,
    }
  }
  const ingreso = clientes * ticket
  return {
    clientes, ingreso, nota,
    titulo: `${clientes} ${clientes === 1 ? 'posible cliente nuevo' : 'posibles clientes nuevos'}: cerca de ${pesos(ingreso)}`,
    texto: `${tuviste}. Si te compra 1 de cada ${de}, ${clientes === 1 ? 'sería 1 cliente nuevo' : `serían ${clientes} clientes nuevos`}: ${clientes} × ${pesos(ticket)} = ${pesos(ingreso)}.`,
  }
}
// "≈ 5 contactos más al mes · 1 posible cliente (~$350)". Sin dinero si no suma un cliente.
function impactoContactos(n, ticket, cierre) {
  const v = valorEnClaro({ contactos: n, ticket, cierre })
  const base = `≈ ${n} ${n === 1 ? 'contacto más' : 'contactos más'} al mes`
  return v?.clientes ? `${base} · ${v.clientes} ${v.clientes === 1 ? 'posible cliente' : 'posibles clientes'} (~${pesos(v.ingreso)})` : base
}

// El mes que acaba de cerrar y el que empieza, en hora de México (para el correo del día 1).
export function mesCerrado(ahora = new Date()) {
  const [a, m] = ahora.toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' }).split('-').map(Number)
  const nom = (i, op) => new Date(Date.UTC(a, i, 15)).toLocaleDateString('es-MX', { ...op, timeZone: 'UTC' })
  return { mes: nom(m - 2, { month: 'long' }), largo: nom(m - 2, { month: 'long', year: 'numeric' }), sigue: nom(m - 1, { month: 'long' }) }
}

// ── 4b) Oportunidad perdida — "lo que se quedó en la mesa" ───────────────────
// La cara opuesta del ROI (encuadre de pérdida). De las visitas del mes que NO
// te contactaron, qué ingreso se fue SI solo una fracción pequeña te hubiera
// escrito y cerraras a tu ritmo. Honesto y conservador: todo "potencial", con
// una captura baja (1 de cada 10) y un piso mínimo de visitas para no exagerar.
// Su fin es motivar a mejorar la ficha, no culpar.
export function oportunidadPerdida(business, { ticket, cierre, captura = 0.1, minVisitas = 10 } = {}) {
  const cat = business.category
  const t = ticket ?? TICKET_SUGERIDO[cat] ?? TICKET_DEFAULT
  const c = cierre ?? CIERRE_SUGERIDO[cat] ?? CIERRE_DEFAULT
  const visitas = delta(business.view_count, business.views_last_month)
  const contactos = contactosMes(business)
  const noContacto = Math.max(0, visitas - contactos)
  if (visitas < minVisitas || noContacto <= 0) return null
  const ingreso = Math.round(noContacto * captura * c * t)
  if (ingreso <= 0) return null
  return {
    visitas, contactos, noContacto,
    captura, ticket: t, cierre: c,
    capturaTexto: `1 de cada ${Math.max(1, Math.round(1 / captura))}`,
    cierreTexto: `1 de cada ${Math.max(1, Math.round(1 / c))}`,
    ingreso,
  }
}

// ── 5) Motor de recomendaciones ─────────────────────────────────────────────
// Catálogo de recomendaciones ESPECÍFICAS por red y por ficha. Cada una lleva:
//   - red:  'instagram' | 'facebook' | 'whatsapp' | 'ficha' | 'contenido'
//   - prio: urgencia (mayor = antes)
//   - test(ctx): decide si APLICA al caso real del negocio (personalización)
//   - icon, text: el consejo accionable
// La idea es que el cliente sienta un comentario de consultor para SU situación,
// no un folleto genérico: solo se muestran las que su test aprueba.

// ¿La ficha ya enseña un precio? (campo "Precio desde" o un "$X" en la descripción).
// Si lo tiene, ningún consejo debe pedirle que lo agregue.
export const tienePrecio = (b) => Number(b?.precio_desde) > 0 || /\$\s?\d/.test(b?.description || '')

// Construye el contexto con todo lo que los tests necesitan.
export function contextoRecos({ business, salud, tasa }) {
  const b = business
  const wa = b.whatsapp_clicks || 0
  const phone = b.phone_clicks || 0
  const maps = b.maps_clicks || 0
  const ig = b.instagram_clicks || 0
  const fb = b.facebook_clicks || 0
  const totalContacto = wa + phone + maps
  return {
    b,
    salud: salud || null,
    tasa: tasa || null,
    wa, phone, maps, ig, fb, totalContacto,
    igMes: delta(b.instagram_clicks, b.instagram_clicks_last_month),
    fbMes: delta(b.facebook_clicks, b.facebook_clicks_last_month),
    waMes: delta(b.whatsapp_clicks, b.whatsapp_clicks_last_month),
    hasIG: !!b.instagram,
    hasFB: !!b.facebook,
    hasWA: !!b.whatsapp,
    tienePrecio: tienePrecio(b),
    hospedaje: b.category === 'Hospedaje',
    restaurante: b.category === 'Restaurantes',
    // Share WhatsApp entre los canales de contacto (0..1).
    waShare: totalContacto > 0 ? wa / totalContacto : 0,
    igShare: ig + fb > 0 ? ig / (ig + fb) : 0,
  }
}

export const RECOS_CATALOGO = [
  // ───────────── INSTAGRAM (15) ─────────────
  { red: 'instagram', prio: 95, icon: '📸', ir: 'contacto', test: (c) => !c.hasIG, text: 'Conecta tu Instagram a la ficha: es la vitrina #1 que revisa el turista de CDMX antes de decidir a dónde ir en Malinalco.' },
  { red: 'instagram', prio: 90, icon: '📉', test: (c) => c.hasIG && c.igMes < 0, text: 'Tus clics a Instagram bajaron este mes. Sube 1 reel esta semana (recorrido, platillo o atardecer): hoy es el formato con más alcance orgánico.' },
  { red: 'instagram', prio: 70, icon: '🎬', test: (c) => c.hasIG, text: 'Publica 1 reel por semana mostrando la experiencia real: Malinalco entra por los ojos. Los reels superan por mucho a la foto fija en alcance.' },
  { red: 'instagram', prio: 68, icon: '📍', test: (c) => c.hasIG, text: 'Etiqueta la ubicación "Malinalco" en cada post y story: así te encuentran quienes buscan el pueblo por lugar.' },
  { red: 'instagram', prio: 66, icon: '📖', test: (c) => c.hasIG, text: 'Sube stories diarias de lo cotidiano (apertura, cocina, huéspedes): mantienen tu perfil arriba en el feed de quien ya te sigue.' },
  { red: 'instagram', prio: 64, icon: '✍️', test: (c) => c.hasIG, text: 'Cuida las primeras 2 líneas del pie: son las que deciden el clic. Arranca con un gancho, no con "Hola a todos".' },
  { red: 'instagram', prio: 62, icon: '💬', test: (c) => c.hasIG, text: 'Responde todos los comentarios y DMs en menos de 1 hora: el algoritmo premia la conversación y el turista decide rápido.' },
  { red: 'instagram', prio: 60, icon: '🤝', test: (c) => c.hasIG, text: 'Haz una colaboración (collab) con @enmalinalco y con otro negocio del pueblo: el post sale en ambos perfiles y duplica alcance.' },
  { red: 'instagram', prio: 58, icon: '📌', test: (c) => c.hasIG, text: 'Arma Highlights fijos: "Menú/Precios", "Cómo llegar" y "Reseñas". Es lo primero que abre quien llega a tu perfil.' },
  { red: 'instagram', prio: 56, icon: '🕗', test: (c) => c.hasIG, text: 'Publica en tu mejor horario (jueves a domingo, 6–9 pm): es cuando el visitante planea su escapada a Malinalco.' },
  { red: 'instagram', prio: 54, icon: '👉', test: (c) => c.hasIG, text: 'Cierra cada post con un CTA claro: "Reserva por WhatsApp" o "Llámanos hoy". Sin llamada a la acción, el like no se vuelve cliente.' },
  { red: 'instagram', prio: 52, icon: '🔁', test: (c) => c.hasIG, text: 'Repostea las fotos que suben tus clientes (UGC) y pídeles que te etiqueten: prueba social gratis y auténtica.' },
  { red: 'instagram', prio: 50, icon: '💰', test: (c) => c.hasIG && c.restaurante, text: 'Pon tu menú y precios visibles en un reel o Highlight: el 70% abandona un perfil de restaurante si no ve cuánto cuesta.' },
  { red: 'instagram', prio: 50, icon: '🛏️', test: (c) => c.hasIG && c.hospedaje, text: 'Muestra la habitación, el baño y la vista en un solo reel: el huésped quiere ver exactamente dónde va a dormir antes de escribirte.' },
  { red: 'instagram', prio: 40, icon: '🏷️', test: (c) => c.hasIG, text: 'Usa 3–5 hashtags locales (#Malinalco #PuebloMagico #EdoMex) en lugar de 30 genéricos: pesan más para tu audiencia real.' },
  { red: 'instagram', prio: 39, icon: '🎠', test: (c) => c.hasIG, text: 'Sube carruseles de 5–7 fotos: Instagram les da más alcance y el usuario pasa más tiempo en tu post (dos señales que premia el algoritmo).' },
  { red: 'instagram', prio: 38, icon: '🔗', test: (c) => c.hasIG, text: 'Deja un solo enlace útil en tu bio (wa.me o tu ficha de En Malinalco): que escribirte sea de un toque, no una búsqueda.' },
  { red: 'instagram', prio: 37, icon: '📌', test: (c) => c.hasIG, text: 'Fija (pin) tus 3 mejores posts arriba del perfil: son la primera impresión de quien te acaba de descubrir.' },
  { red: 'instagram', prio: 36, icon: '🎵', test: (c) => c.hasIG, text: 'Usa un audio en tendencia en tus reels: Instagram empuja el contenido que monta sobre sonidos populares.' },
  { red: 'instagram', prio: 35, icon: '❓', test: (c) => c.hasIG, text: 'Usa stickers de pregunta y encuestas en stories ("¿Qué platillo pedimos este finde?"): la interacción sube tu alcance con quien ya te sigue.' },
  { red: 'instagram', prio: 34, icon: '📍', test: (c) => c.hasIG, text: 'Geo-etiqueta también puntos famosos (Zona Arqueológica, Convento, Los Bichos): alcanzas a quien explora el pueblo por ubicación.' },
  { red: 'instagram', prio: 33, icon: '🗓️', test: (c) => c.hasIG, text: 'Programa tu contenido con Meta Business Suite: aunque tengas una semana llena, no dejas tu perfil abandonado.' },
  { red: 'instagram', prio: 32, icon: '👨‍🍳', test: (c) => c.hasIG, text: 'Muestra el detrás de cámaras (cocina, equipo, el anfitrión): humanizar la marca genera confianza y cercanía antes de la visita.' },
  { red: 'instagram', prio: 31, icon: '🤳', test: (c) => c.hasIG, text: 'Haz canje con micro-influencers locales (una comida o una noche a cambio de contenido): alcance real y barato con su audiencia de la región.' },
  { red: 'instagram', prio: 30, icon: '📚', test: (c) => c.hasIG, text: 'Arma Guías de Instagram ("Un día en Malinalco", "Dónde comer trucha"): contenido que se guarda y comparte, y te posiciona como experto del pueblo.' },

  // ───────────── FACEBOOK (13) ─────────────
  { red: 'facebook', prio: 93, icon: '👍', ir: 'contacto', test: (c) => !c.hasFB, text: 'Agrega tu Facebook a la ficha: ahí viven los grupos de "escapadas desde CDMX/Edomex" y "qué hacer en Malinalco" donde se decide el fin de semana.' },
  { red: 'facebook', prio: 88, icon: '📉', test: (c) => c.hasFB && c.fbMes < 0, text: 'Tus clics a Facebook bajaron este mes. Publica en 2–3 grupos de la región con una foto fuerte y tu WhatsApp: es tráfico que convierte.' },
  { red: 'facebook', prio: 70, icon: '📅', test: (c) => c.hasFB, text: 'Crea un Evento de Facebook por cada fecha fuerte de Malinalco (puente, Semana Santa, posadas): aparece a los locales y a quien busca planes.' },
  { red: 'facebook', prio: 68, icon: '👥', test: (c) => c.hasFB, text: 'Publica 1–2 veces/semana en grupos de escapadas de CDMX y Edomex. No más: Facebook penaliza el spam.' },
  { red: 'facebook', prio: 66, icon: '🔗', test: (c) => c.hasFB, text: 'Mantén horarios, WhatsApp y dirección idénticos a tu ficha de En Malinalco: la coherencia entre canales genera confianza y cierra ventas.' },
  { red: 'facebook', prio: 64, icon: '🖼️', test: (c) => c.hasFB, text: 'Sube álbumes de fotos por temporada: Facebook todavía da buen alcance orgánico a los álbumes, más que a un post suelto.' },
  { red: 'facebook', prio: 62, icon: '⭐', test: (c) => c.hasFB, text: 'Activa las recomendaciones/reseñas de tu página y responde cada una: son las que lee el visitante antes de escribirte.' },
  { red: 'facebook', prio: 60, icon: '💬', test: (c) => c.hasFB, text: 'Pon el botón "Enviar WhatsApp" o "Reservar" en tu página y responde Messenger rápido: el badge "muy receptivo" sube la conversión.' },
  { red: 'facebook', prio: 58, icon: '📰', test: (c) => c.hasFB, text: 'Comparte en tu página las historias de En Malinalco donde te mencionamos: doble alcance y refuerzas que eres referente del pueblo.' },
  { red: 'facebook', prio: 56, icon: '📐', test: (c) => c.hasFB, text: 'Sube fotos verticales y horizontales: así se ven bien en el feed y en historias sin recortarse.' },
  { red: 'facebook', prio: 54, icon: '🎯', test: (c) => c.hasFB, text: 'Si pruebas pauta, invierte poco ($100–150) segmentando a CDMX y Toluca, 25–55 años: es tu turista real de fin de semana.' },
  { red: 'facebook', prio: 50, icon: '🍽️', test: (c) => c.hasFB && c.restaurante, text: 'Publica tu menú del fin de semana cada jueves: la gente de la ciudad arma su plan de comida en Malinalco con 2–3 días de anticipación.' },
  { red: 'facebook', prio: 50, icon: '🏡', test: (c) => c.hasFB && c.hospedaje, text: 'Publica disponibilidad del próximo puente con fotos y precio: el huésped compara y reserva con semanas de anticipación.' },
  { red: 'facebook', prio: 49, icon: '📋', test: (c) => c.hasFB, text: 'Completa toda la info de tu página (horarios, servicios, precios, zona): Facebook usa esos datos para recomendarte a quien busca en Malinalco.' },
  { red: 'facebook', prio: 48, icon: '📌', test: (c) => c.hasFB, text: 'Fija una publicación destacada con tu promo o plato estrella actual: es lo primero que ve quien entra a tu página.' },
  { red: 'facebook', prio: 47, icon: '🎬', test: (c) => c.hasFB, text: 'Reutiliza tus reels de Instagram como Reels de Facebook: es alcance orgánico extra sin crear nada nuevo.' },
  { red: 'facebook', prio: 46, icon: '🎥', test: (c) => c.hasFB, text: 'Sube el video del recorrido directo a Facebook (no un link de YouTube): el video nativo pesa mucho más en el alcance.' },
  { red: 'facebook', prio: 45, icon: '🫶', test: (c) => c.hasFB, text: 'Responde las reseñas negativas con calma y una solución pública: demuestra servicio a los cientos que las leen, no solo a quien se quejó.' },
  { red: 'facebook', prio: 44, icon: '🎟️', test: (c) => c.hasFB, text: 'Crea una Oferta (Offer) con cupón para el fin de semana: Facebook la distribuye y la gente la guarda para canjearla contigo.' },
  { red: 'facebook', prio: 43, icon: '📣', test: (c) => c.hasFB, text: 'Invita a tus clientes contentos a seguir y dar "me gusta" a tu página: cada seguidor nuevo amplía tu alcance futuro gratis.' },
  { red: 'facebook', prio: 42, icon: '🏷️', test: (c) => c.hasFB, text: 'Etiqueta la ubicación Malinalco y a @EnMalinalco en cada publicación: entras en los feeds de quienes siguen al pueblo.' },
  { red: 'facebook', prio: 41, icon: '📖', test: (c) => c.hasFB, text: 'Sube Historias de Facebook a diario (puedes sincronizarlas con las de Instagram): mantienen tu página activa arriba del feed.' },
  { red: 'facebook', prio: 40, icon: '🛍️', test: (c) => c.hasFB, text: 'Si vendes productos o experiencias, publícalos en Marketplace: es un escaparate extra donde la gente de la región ya está comprando.' },

  // ───────────── WHATSAPP (13) ─────────────
  { red: 'whatsapp', prio: 96, icon: '💬', ir: 'contacto', test: (c) => !c.hasWA, text: 'Agrega tu WhatsApp a la ficha: es tu canal de venta #1. Sin él, el cliente interesado no tiene cómo cerrar contigo en el momento.' },
  { red: 'whatsapp', prio: 85, icon: '📍', test: (c) => c.maps >= 10 && c.waShare < 0.4, text: 'Muchos piden "cómo llegar" pero pocos te escriben. Pon un botón de WhatsApp con "¿Hay lugar hoy?" y empuja el contacto antes de que lleguen.' },
  { red: 'whatsapp', prio: 80, icon: '⚡', test: (c) => c.totalContacto >= 8 && c.waShare >= 0.55, text: `WhatsApp es tu canal fuerte. Usa WhatsApp Business con catálogo y respuestas rápidas: le exprimes el canal que tus clientes ya prefieren.` },
  { red: 'whatsapp', prio: 72, icon: '🏪', test: (c) => c.hasWA, text: 'Cámbiate a WhatsApp Business (gratis): catálogo con precios, horario, dirección y perfil del negocio en un solo lugar.' },
  { red: 'whatsapp', prio: 70, icon: '🤖', test: (c) => c.hasWA, text: 'Configura el mensaje de bienvenida automático: responde al instante aunque estés ocupado y no pierdes al cliente impaciente.' },
  { red: 'whatsapp', prio: 68, icon: '⌨️', test: (c) => c.hasWA, text: 'Guarda respuestas rápidas para "precios", "disponibilidad" y "menú": contestas en segundos lo que preguntan 20 veces al día.' },
  { red: 'whatsapp', prio: 66, icon: '📣', test: (c) => c.hasWA, text: 'Sube Estados de WhatsApp con la promo del fin: muchos clientes los ven y es gratis. Es tu "historia" directa a quien ya te escribió.' },
  { red: 'whatsapp', prio: 64, icon: '🔗', test: (c) => c.hasWA, text: 'Usa un link wa.me con mensaje pre-llenado ("Hola, vi tu ficha en En Malinalco"): sabes de dónde viene cada contacto y arrancas la charla.' },
  { red: 'whatsapp', prio: 62, icon: '⏱️', test: (c) => c.hasWA, text: 'Responde en menos de 1 hora: la velocidad es el factor #1 de cierre. El que tarda, pierde la reserva con el de al lado.' },
  { red: 'whatsapp', prio: 58, icon: '🏷️', test: (c) => c.hasWA, text: 'Usa etiquetas para separar reservas, dudas y clientes frecuentes: das seguimiento ordenado y no se te cae ninguna venta.' },
  { red: 'whatsapp', prio: 56, icon: '✅', test: (c) => c.hasWA && c.hospedaje, text: 'Confirma y recuerda la reserva por WhatsApp un día antes: baja los "no show" y el huésped llega tranquilo.' },
  { red: 'whatsapp', prio: 54, icon: '⭐', test: (c) => c.hasWA, text: 'Pide la reseña por WhatsApp justo después de la visita, con el link directo: es cuando el cliente está más feliz y sí te la deja.' },
  { red: 'whatsapp', prio: 50, icon: '💰', test: (c) => c.hasWA, text: 'Ten el catálogo con precios visible: evitas el "¿cuánto cuesta?" y filtras a quien sí va a comprar.' },
  { red: 'whatsapp', prio: 49, icon: '📢', test: (c) => c.hasWA, text: 'Usa listas de difusión (con permiso) para avisar la promo del fin a quienes ya te escribieron: llega al chat personal, no a un feed saturado.' },
  { red: 'whatsapp', prio: 48, icon: '🔳', test: (c) => c.hasWA, text: 'Imprime tu código QR de WhatsApp en la mesa o la recepción: un escaneo y ya te escriben para pedir, reservar o dejar reseña.' },
  { red: 'whatsapp', prio: 47, icon: '🕑', test: (c) => c.hasWA, text: 'Configura tu horario de atención y un mensaje de ausencia: quien escribe de noche sabe cuándo le respondes y no se va con otro.' },
  { red: 'whatsapp', prio: 46, icon: '🔁', test: (c) => c.hasWA, text: 'Manda un mensaje de seguimiento al día siguiente ("¿Cómo la pasaste? Déjanos tu reseña aquí"): recuperas clientes y subes tu reputación.' },
  { red: 'whatsapp', prio: 45, icon: '💳', test: (c) => c.hasWA, text: 'Ofrece apartar por WhatsApp con un anticipo (link de pago): aseguras la venta y bajas las cancelaciones de última hora.' },
  { red: 'whatsapp', prio: 44, icon: '⭐', test: (c) => c.hasWA, text: 'Etiqueta a tus clientes frecuentes y mándales una promo exclusiva de vez en cuando: el cliente que regresa es el más barato de conseguir.' },
  { red: 'whatsapp', prio: 43, icon: '📲', test: (c) => c.hasWA, text: 'Pon tu link wa.me en tu bio de Instagram, tu página de Facebook y tu Google: un solo toque para escribirte desde donde te encuentren.' },
  { red: 'whatsapp', prio: 42, icon: '📍', test: (c) => c.hasWA && c.hospedaje, text: 'Al confirmar la reserva, comparte tu ubicación en vivo o el mapa: el huésped llega sin perderse por las calles del pueblo.' },
  { red: 'whatsapp', prio: 41, icon: '🖼️', test: (c) => c.hasWA, text: 'Cuida las fotos del catálogo: buena luz y precio por producto o habitación. El catálogo es tu vitrina dentro del chat.' },
  { red: 'whatsapp', prio: 40, icon: '🔔', test: (c) => c.hasWA, text: 'Confirma disponibilidad en tiempo real por WhatsApp antes de cerrar: evitas el no-show y el sobrecupo en temporada alta.' },

  // ───────────── FICHA (conversión) ─────────────
  { red: 'ficha', prio: 100, icon: '🧩', ir: 'negocio', test: (c) => c.salud && c.salud.score < 70 && c.salud.faltantes.length > 0, text: null /* se arma dinámico abajo */ },
  { red: 'ficha', prio: 92, icon: '🪝', ir: 'fotos', test: (c) => c.tasa && c.tasa.vistas >= 20 && c.tasa.pct !== null && c.tasa.pct < 5, text: null },
  { red: 'ficha', prio: 48, icon: '📸', ir: 'fotos', test: (c) => c.salud && c.salud.nFotos < c.salud.maxFotos, text: null },

  // ───────────── CONTENIDO / temporada (siempre hay algo) ─────────────
  { red: 'contenido', prio: 25, icon: '🗓️', test: () => true, text: 'Mándanos 3 fotos nuevas para tu próxima mención en nuestras redes y para la temporada que viene en Malinalco.' },
  { red: 'contenido', prio: 18, icon: '📝', ir: 'negocio', test: (c) => !c.tienePrecio, text: 'Agrega precios y una descripción con gancho a tu ficha: lo que mejor convierte vista en contacto.' },
]

// Rellena los textos dinámicos (ficha) según el caso.
function textoReco(item, c) {
  if (item.text) return item.text
  if (item.prio === 100) return `Completa tu ficha (${c.salud.score}/100): te falta ${c.salud.faltantes.slice(0, 2).join(' y ')}. Las fichas completas reciben hasta 3× más contactos.`
  if (item.prio === 92) return `Cambia tu foto principal${c.tienePrecio ? '' : ' y agrega tu precio'}: desde que abriste tu ficha, ${c.tasa.pct} de cada 100 vistas ${c.tasa.pct === 1 ? 'terminó' : 'terminaron'} en contacto. La primera foto es la que decide.`
  if (item.prio === 48) return `Sube tus fotos faltantes (vas ${c.salud.nFotos}/${c.salud.maxFotos}): cada foto extra sube las vistas y el tiempo en tu ficha.`
  return ''
}

// Devuelve las recomendaciones aplicables AGRUPADAS por red (para la vista de
// detalle / solapa flotante). Cada red trae solo las que aplican a su caso.
export function recomendacionesPorRed(ctx, maxPorRed = 12) {
  const grupos = {}
  for (const item of RECOS_CATALOGO) {
    let aplica = false
    try { aplica = item.test(ctx) } catch { aplica = false }
    if (!aplica) continue
    const g = (grupos[item.red] = grupos[item.red] || [])
    g.push({ prio: item.prio, icon: item.icon, text: textoReco(item, ctx), ir: item.ir || null })
  }
  for (const k of Object.keys(grupos)) {
    grupos[k] = grupos[k].sort((a, b) => b.prio - a.prio).slice(0, maxPorRed)
  }
  return grupos
}

// Resumen plano: las `max` más relevantes, con diversidad (máx. 1 por red salvo
// que falten). Para la tarjeta del panel y el correo.
export function recomendaciones(input, max = 3) {
  const ctx = input.wa !== undefined ? input : contextoRecos(input)
  const grupos = recomendacionesPorRed(ctx)
  const planas = []
  for (const red of Object.keys(grupos)) {
    for (const r of grupos[red]) planas.push({ ...r, red })
  }
  planas.sort((a, b) => b.prio - a.prio)
  // Primero una por red (diversidad), luego rellena por prioridad.
  const vistos = new Set()
  const top = []
  for (const r of planas) {
    if (top.length >= max) break
    if (vistos.has(r.red)) continue
    vistos.add(r.red)
    top.push(r)
  }
  for (const r of planas) {
    if (top.length >= max) break
    if (top.includes(r)) continue
    top.push(r)
  }
  return top.slice(0, max).map(({ icon, text, red, ir }) => ({ icon, text, red, ir }))
}

// ── 5b) Lectura del Consultor ───────────────────────────────────────────────
// El diferenciador BI: un párrafo narrativo que LEE los datos y le habla al
// dueño como un consultor. No es un dato suelto (eso lo da Google); es la
// interpretación + el siguiente paso. Rule-based, siempre coherente.
export function lecturaConsultor({ business, salud, tasa, roi, ranking }) {
  const b = business
  const vistasMes = delta(b.view_count, b.views_last_month)
  const frases = []

  // 1) Apertura: el pulso del mes (crecimiento de vistas).
  // (`views_last_month` es el acumulado al corte, no las vistas del mes anterior: no da para un "% vs. mes pasado").
  if (vistasMes > 0) {
    frases.push(`Este mes tu ficha sumó ${vistasMes} ${vistasMes === 1 ? 'vista' : 'vistas'} en En Malinalco.`)
  } else if ((b.view_count || 0) > 0) {
    frases.push(`Tu ficha lleva ${b.view_count} ${b.view_count === 1 ? 'vista' : 'vistas'} en total en En Malinalco.`)
  } else {
    frases.push('Tu ficha acaba de arrancar. En cuanto empiece a recibir visitas, aquí te diré exactamente qué está funcionando y qué ajustar.')
  }

  // 2) El cuello de botella: conversión o salud de ficha.
  if (tasa && tasa.pct !== null && tasa.vistas >= 15 && tasa.pct < 5) {
    frases.push(`Pero ojo: desde que abriste tu ficha, solo ${tasa.pct} de cada 100 vistas ${tasa.pct === 1 ? 'terminó' : 'terminaron'} en contacto. El cuello de botella está en tu ficha —casi siempre es la foto principal${tienePrecio(b) ? '' : ' o que falta el precio'}—, no en el alcance.`)
  } else if (salud && salud.score < 70 && salud.faltantes.length) {
    frases.push(`Tu mayor oportunidad ahora es completar la ficha (vas ${salud.score}/100): te falta ${salud.faltantes.slice(0, 2).join(' y ')}. Las fichas completas convierten hasta 3× más.`)
  } else if (tasa && tasa.pct !== null && tasa.pct >= 7) {
    frases.push(`Y lo mejor: tu ficha convierte bien (${tasa.pct}% de quienes te ven te contactan). El motor funciona; ahora toca echarle más gente encima con redes.`)
  }

  // 3) Posición competitiva.
  if (ranking) {
    if (ranking.pos === 1) frases.push(`Vas en el #1 de tu categoría en el pueblo: eres el referente. Defiende ese lugar manteniendo fotos y promos frescas.`)
    else if (ranking.pos <= 3) frases.push(`Estás en el Top ${ranking.pos} de ${ranking.n} en tu categoría. Un empujón en redes y peleas el primer lugar.`)
    else frases.push(`Vas #${ranking.pos} de ${ranking.n} en tu categoría: hay techo para subir, y las recomendaciones de abajo son tu camino.`)
  }

  // 4) Cierre accionable (sin estimaciones de dinero).
  frases.push('Ataca lo de arriba esta semana y el próximo mes se nota. Yo te voy marcando el camino.')

  return frases.join(' ')
}

// Titular del Ojo de Jaguar ("Mirador"): la lectura en dos frases y una línea de apoyo.
// `completo` = Cuāuhtli en adelante; Malinalli solo ve sus números, sin interpretación.
export function titularConsultor({ business, salud, tasa, ranking, completo = true }) {
  const mes = delta(business.view_count, business.views_last_month)
  const suma = mes > 0 ? `Sumaste ${mes} ${mes === 1 ? 'vista' : 'vistas'} este mes.` : null
  const dePor100 = tasa && tasa.pct !== null && tasa.vistas >= 20
    ? `De cada 100 que te ven, ${tasa.pct} te ${tasa.pct === 1 ? 'contacta' : 'contactan'}.` : ''
  if (!(business.view_count > 0)) {
    return { a: 'Tu ficha acaba de arrancar.', b: 'Compártela hoy.', sub: 'Con las primeras visitas empiezo a decirte qué funciona y qué ajustar.' }
  }
  if (!completo) return { a: suma || 'Empieza un mes nuevo.', b: '', sub: dePor100 }
  if (dePor100 && tasa.pct < 5) {
    return {
      a: ranking?.pos === 1 && mes > 0 ? 'Te ven más que a nadie en tu categoría.' : 'Ya te están viendo.',
      b: 'Falta que te escriban.', sub: `${dePor100} El freno está en la ficha, no en el alcance.`,
    }
  }
  if (salud && salud.score < 70 && salud.faltantes.length) {
    return { a: 'Tu ficha va a medias.', b: 'Complétala y te eligen más.', sub: `Te falta ${salud.faltantes.slice(0, 2).join(' y ')}.` }
  }
  if (dePor100 && tasa.pct >= 7) return { a: 'Tu ficha convence.', b: 'Falta que más gente la vea.', sub: `${dePor100} Ahora toca moverla en redes.` }
  return { a: suma || 'Empieza un mes nuevo.', b: 'Ahora, a moverla en redes.', sub: dePor100 }
}

// Parte un consejo en título y detalle: el catálogo está escrito "Haz esto: por esta razón".
export function partirConsejo(texto) {
  const t = String(texto || '').trim()
  const m = t.match(/^(.+?)(?::|\.)\s+(.+)$/s)
  if (!m) return { titulo: t.replace(/\.$/, ''), detalle: '' }
  return { titulo: m[1], detalle: m[2].replace(/^./, (c) => c.toUpperCase()) }
}

// Mes en curso en Malinalco, para el encabezado ("Diciembre").
export const mesActual = () =>
  new Intl.DateTimeFormat('es-MX', { month: 'long', timeZone: 'America/Mexico_City' }).format(new Date()).replace(/^./, (c) => c.toUpperCase())

// ── 5c) Alertas proactivas ──────────────────────────────────────────────────
// Detecta lo urgente del mes y lo pone al frente. Tono 'alta' = atender ya.
export function alertas(ctx, max = 3) {
  const c = ctx
  const out = []
  const push = (prio, tono, icon, text, clave = null) => out.push({ prio, tono, icon, text, clave })

  const caida = (mes, base, nombre, consejo) => {
    if (base >= 8 && mes < 0 && Math.abs(mes) / base >= 0.25) {
      const pct = Math.round((Math.abs(mes) / base) * 100)
      push(90, 'alta', '⚠️', `Tus ${nombre} cayeron ${pct}% vs. el mes pasado. ${consejo}`)
    }
  }
  caida(c.igMes, (c.b.instagram_clicks_last_month || 0), 'clics a Instagram', 'Sube 1 reel esta semana para recuperar alcance.')
  caida(c.fbMes, (c.b.facebook_clicks_last_month || 0), 'clics a Facebook', 'Publica en 2–3 grupos de escapadas de la región.')
  caida(c.waMes, (c.b.whatsapp_clicks_last_month || 0), 'contactos por WhatsApp', 'Revisa que tu botón y tu número estén visibles y responde rápido.')

  if (!c.hasWA) push(95, 'alta', '📵', 'No tienes WhatsApp en tu ficha: es tu canal de venta #1. Agrégalo hoy.')
  if (c.tasa && c.tasa.pct !== null && c.tasa.vistas >= 20 && c.tasa.pct < 4) {
    push(80, 'alta', '🪫', `Te ven mucho pero casi nadie te contacta (${c.tasa.pct}%). Atiende tu foto principal${c.tienePrecio ? '' : ' y agrega precios'}.`, 'tasa')
  }
  if (c.salud && c.salud.score < 50) {
    push(70, 'media', '🧩', `Tu ficha está a medias (${c.salud.score}/100). Completarla es lo que más rápido sube tus contactos.`)
  }

  return out.sort((a, b) => b.prio - a.prio).slice(0, max)
}

// ── 5d) Meta del mes ────────────────────────────────────────────────────────
// Progreso de contactos del mes contra la meta que fija el dueño. Sin meta,
// sugiere una (el mes pasado +20%, mínimo 5).
export function metaProgreso(business) {
  const actual = contactosMes(business)
  const meta = business.meta_contactos || null
  const prevMes =
    (business.whatsapp_clicks_last_month || 0) + (business.phone_clicks_last_month || 0) + (business.maps_clicks_last_month || 0)
  // No podemos reconstruir los contactos del mes pasado (solo el corte), así que
  // la sugerencia se basa en el total del mes actual proyectado.
  const sugerida = Math.max(5, Math.round((actual || prevMes || 5) * 1.2))
  if (!meta) return { meta: null, actual, sugerida, pct: null }
  return { meta, actual, sugerida, pct: Math.min(100, Math.round((actual / meta) * 100)) }
}

// ── 5e) Lo sumado este mes ──────────────────────────────────────────────────
// Solo el número del mes. El corte guarda el ACUMULADO, así que dividir entre él daba
// un "% vs. mes pasado" falso (dic 2026).
export function sumadoMes(business) {
  return { vistas: delta(business.view_count, business.views_last_month), contactos: contactosMes(business) }
}

// ── 6) Agregadores de Fase 2 (sobre la tabla `events`) ──────────────────────
// Reciben el arreglo crudo de eventos del negocio y devuelven vistas listas.
// Cada evento: { kind, ref, country, region, created_at }. Puras, sin red.

const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

const DOW_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const horaCorta = (h) => `${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}`

// El bloque fijo de 3 horas (0–3, 3–6…) con más movimiento. Son los mismos bloques que se
// dibujan en el mapa: así el texto siempre señala un cuadro que se ve encendido.
function mejorBloque(grid) {
  let mejor = null
  for (let dow = 0; dow < 7; dow++) for (let h = 0; h < 24; h += 3) {
    const suma = grid[dow][h] + grid[dow][h + 1] + grid[dow][h + 2]
    if (!mejor || suma > mejor.suma) mejor = { dow, h, suma }
  }
  return mejor
}
function gridHoras(events) {
  const grid = Array.from({ length: 7 }, () => new Array(24).fill(0))
  for (const e of events) {
    if (isNaN(new Date(e.created_at))) continue
    const { dow, h } = horaMx(e.created_at)
    grid[dow][h] += 1
  }
  return grid
}

// Mapa de calor día (0=Dom..6=Sáb) × bloque de 3 horas, en hora de México (nunca
// getHours(): el servidor de Vercel corre en UTC y todo salía 6 horas corrido).
export function heatmap(events = []) {
  const grid = gridHoras(events)
  const bloques = grid.map((f) => Array.from({ length: 8 }, (_, i) => f[i * 3] + f[i * 3 + 1] + f[i * 3 + 2]))
  const mejor = mejorBloque(grid)
  const hay = mejor && mejor.suma > 0
  const mejorTexto = hay ? `${DOW_LARGO[mejor.dow]} de ${horaCorta(mejor.h)} a ${horaCorta(mejor.h + 3)}` : null
  // Versión corta para la entrada del panel; con menos de 3 en la franja no se opina.
  const mejorCorto = mejor && mejor.suma >= 3 ? `${DOW[mejor.dow]} ${mejor.h}–${mejor.h + 3} h` : null
  return { bloques, max: hay ? mejor.suma : 0, dias: DOW, mejorTexto, mejorCorto }
}

// Atribución: cuántas interacciones trajo cada origen (historia/evento/etc).
// Nombre legible de un origen (ref): nunca slugs crudos frente al dueño.
const NOMBRE_RED = { facebook: 'Facebook', instagram: 'Instagram', whatsapp: 'WhatsApp', tiktok: 'TikTok', x: 'X (Twitter)' }
export function nombreOrigen(ref, tituloHistoria = null) {
  const [tipo, ...resto] = String(ref || '').split(':')
  const slug = resto.join(':')
  const bonito = (t) => t.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
  if (tipo === 'historia') return { nombre: (tituloHistoria && tituloHistoria(slug)) || bonito(slug), icono: '📖' }
  if (tipo === 'evento') return { nombre: bonito(slug), icono: '🎟️' }
  if (tipo === 'categoria') return { nombre: `Tu categoría en el directorio · ${CATEGORIA_POR_SLUG[slug]?.nombre || bonito(slug)}`, icono: '🗂️' }
  if (tipo === 'directorio') return { nombre: 'Buscador del directorio', icono: '🔎' }
  if (tipo === 'inicio') return { nombre: 'Portada de En Malinalco', icono: '🏠' }
  if (tipo === 'red') return { nombre: NOMBRE_RED[slug] || bonito(slug), icono: '📱' }
  if (tipo === 'buscador') return { nombre: slug === 'google' ? 'Google' : 'Otros buscadores', icono: '🌐' }
  return { nombre: bonito(String(ref || 'Directo')), icono: '🔗' }
}

export function atribucion(events = [], tituloHistoria = null) {
  const acc = {}
  for (const e of events) {
    const ref = e.ref
    if (!ref) continue
    const [tipo, ...resto] = String(ref).split(':')
    const slug = resto.join(':')
    const key = ref
    acc[key] = acc[key] || { ref, tipo, slug, ...nombreOrigen(ref, tituloHistoria), vistas: 0, contactos: 0 }
    if (e.kind === 'view') acc[key].vistas += 1
    else acc[key].contactos += 1
  }
  return Object.values(acc).sort((a, b) => (b.vistas + b.contactos) - (a.vistas + a.contactos))
}

// Nombres elegantes de lugar: de códigos crudos (CMX, MEX, MOR, MX) a nombres
// que den orgullo leer. Si ya viene un nombre legible (ciudad), se respeta.
const ESTADOS_MX = {
  AGU: 'Aguascalientes', BCN: 'Baja California', BCS: 'Baja California Sur',
  CAM: 'Campeche', CHP: 'Chiapas', CHH: 'Chihuahua', CMX: 'Ciudad de México',
  COA: 'Coahuila', COL: 'Colima', DUR: 'Durango', GUA: 'Guanajuato',
  GRO: 'Guerrero', HID: 'Hidalgo', JAL: 'Jalisco', MEX: 'Estado de México',
  MIC: 'Michoacán', MOR: 'Morelos', NAY: 'Nayarit', NLE: 'Nuevo León',
  OAX: 'Oaxaca', PUE: 'Puebla', QUE: 'Querétaro', ROO: 'Quintana Roo',
  SLP: 'San Luis Potosí', SIN: 'Sinaloa', SON: 'Sonora', TAB: 'Tabasco',
  TAM: 'Tamaulipas', TLA: 'Tlaxcala', VER: 'Veracruz', YUC: 'Yucatán',
  ZAC: 'Zacatecas', DIF: 'Ciudad de México',
}
const PAISES = {
  MX: 'México', US: 'Estados Unidos', CA: 'Canadá', ES: 'España',
  GB: 'Reino Unido', FR: 'Francia', DE: 'Alemania', AR: 'Argentina', SG: 'Singapur',
  IT: 'Italia', NL: 'Países Bajos', JP: 'Japón', PE: 'Perú', GT: 'Guatemala',
  HK: 'Hong Kong', CN: 'China', IN: 'India', KR: 'Corea del Sur', AU: 'Australia', IE: 'Irlanda',
  CH: 'Suiza', BE: 'Bélgica', PT: 'Portugal', SE: 'Suecia', CR: 'Costa Rica', VE: 'Venezuela', EC: 'Ecuador', UY: 'Uruguay',
  CO: 'Colombia', CL: 'Chile', BR: 'Brasil',
}
export function lugarBonito(code) {
  if (!code) return 'Desconocido'
  const c = String(code).trim()
  if (!c) return 'Desconocido'
  const up = c.toUpperCase()
  if (ESTADOS_MX[up]) return ESTADOS_MX[up]
  const m = up.match(/^MX-([A-Z]{2,3})$/)
  if (m && ESTADOS_MX[m[1]]) return ESTADOS_MX[m[1]]
  if (PAISES[up]) return PAISES[up]
  return c // nombre legible (ciudad u otro): se respeta tal cual
}

// País en español. Los que no están en PAISES salen de Intl (CZ → Chequia).
function paisBonito(code) {
  const up = String(code || '').trim().toUpperCase()
  if (PAISES[up]) return PAISES[up]
  try { return new Intl.DisplayNames(['es-MX'], { type: 'region' }).of(up) || up } catch { return up || 'Desconocido' }
}

// Ciudades que Vercel manda en inglés, y lugares donde ciudad y país son lo mismo.
const CIUDADES = { 'mexico city': 'Ciudad de México' }
const CIUDAD_ESTADO = new Set(['SG', 'HK', 'MO', 'MC', 'VA'])

// "Toluca" si es de México; "Dallas - Estados Unidos" si es del extranjero.
// Sin ciudad (visitas anteriores al cambio): estado en México, país fuera.
export function lugarDeVisita({ country, region, city } = {}) {
  const pais = String(country || '').trim().toUpperCase()
  const fuera = pais && pais !== 'MX'
  const ciudad = city ? (CIUDADES[String(city).trim().toLowerCase()] || String(city).trim()) : ''
  if (fuera) return ciudad && !CIUDAD_ESTADO.has(pais) ? `${ciudad} - ${paisBonito(pais)}` : paisBonito(pais)
  return ciudad || lugarBonito(region || country)
}

// Origen geográfico aproximado, por ciudad. Top primero. En cuanto hay
// MIN_CON_CIUDAD visitas con ciudad se usan solo esas, para no mezclar
// ciudades con los estados y países de las visitas viejas.
const MIN_CON_CIUDAD = 10
export function origenGeografico(events = []) {
  const vistas = events.filter((e) => e.kind === 'view')
  const conCiudad = vistas.filter((e) => e.city)
  const base = conCiudad.length >= MIN_CON_CIUDAD ? conCiudad : vistas
  const total = base.length
  const acc = {}
  for (const e of base) {
    const label = lugarDeVisita(e)
    acc[label] = (acc[label] || 0) + 1
  }
  const filas = Object.entries(acc)
    .map(([label, n]) => ({ label, n, pct: total > 0 ? Math.round((n / total) * 100) : 0 }))
    .sort((a, b) => b.n - a.n)
  return { total, filas: filas.slice(0, 6) }
}

// Serie de tiempo: interacciones por día (últimos `dias` días, con el día de México).
const FMT_DIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' })
export function serieTiempo(events = [], dias = 30) {
  const hoy = new Date(`${FMT_DIA.format(new Date())}T12:00:00Z`).getTime()
  const buckets = []
  const idx = {}
  for (let i = dias - 1; i >= 0; i--) {
    const key = new Date(hoy - i * 864e5).toISOString().slice(0, 10)
    idx[key] = buckets.length
    buckets.push({ dia: key, vistas: 0, contactos: 0 })
  }
  for (const e of events) {
    const key = FMT_DIA.format(new Date(e.created_at))
    if (idx[key] === undefined) continue
    if (e.kind === 'view') buckets[idx[key]].vistas += 1
    else buckets[idx[key]].contactos += 1
  }
  return buckets
}

// ── Formato de dinero (es-MX) ───────────────────────────────────────────────
export function pesos(n) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN', maximumFractionDigits: 0,
  }).format(n || 0)
}

// ── 7) Diagnóstico del Jaguar — "lo que Google jamás te dirá" ───────────────
// Pasa de mostrar datos a DIAGNOSTICAR: por canal, problema → acción → impacto.
// Compara tu mezcla de canales contra el promedio (solo agregados) de tu
// categoría, cruza tu hora pico con tu horario, lee qué historia te trae
// clientes y cuánto te falta para rebasar al de arriba en el ranking.
// Honesto: cada regla exige un mínimo de datos; si no alcanza, no opina.

// Canal de un `ref` de evento (espejo de public.canal_de_ref en la BD).
export function canalDeRef(r) {
  if (!r) return 'directo'
  if (r.startsWith('red:facebook')) return 'facebook'
  if (r.startsWith('red:instagram')) return 'instagram'
  if (r.startsWith('red:whatsapp')) return 'whatsapp'
  if (r.startsWith('red:')) return 'otras_redes'
  if (r.startsWith('buscador:')) return 'google'
  if (r.startsWith('historia') || r.startsWith('evento')) return 'historias'
  return 'directorio'
}

// `ref` a partir del Referer / utm_source de quien llega de fuera del sitio.
export function refDeOrigen(referer, utm) {
  const s = `${utm || ''} ${referer || ''}`.toLowerCase()
  if (!s.trim()) return null
  if (/enmalinalco\.com/.test(referer || '') && !utm) return null
  if (/facebook|fb\.com|fb\.me|\bfb\b|messenger/.test(s)) return 'red:facebook'
  if (/instagram|\big\b/.test(s)) return 'red:instagram'
  if (/whatsapp|wa\.me/.test(s)) return 'red:whatsapp'
  if (/tiktok/.test(s)) return 'red:tiktok'
  if (/t\.co|twitter|x\.com/.test(s)) return 'red:x'
  if (/google\./.test(s) || /\bgoogle\b/.test(s)) return 'buscador:google'
  if (/bing\.|duckduckgo|yahoo\.|ecosia/.test(s)) return 'buscador:otro'
  return null
}

const NOMBRE_CANAL = { facebook: 'Facebook', instagram: 'Instagram', google: 'Google', historias: 'Historias' }
const DIA_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const FMT_HORA = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: '2-digit', hour12: false })
function horaMx(iso) {
  const parts = FMT_HORA.formatToParts(new Date(iso))
  const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
  return { dow: map[parts.find((p) => p.type === 'weekday')?.value] ?? 0, h: (parseInt(parts.find((p) => p.type === 'hour')?.value, 10) || 0) % 24 }
}
const toMin = (t) => { if (!t) return null; const [h, m] = String(t).split(':'); return (+h || 0) * 60 + (+m || 0) }
const pct = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0)

export function diagnosticoJaguar({ business, events = [], bench = null, hours = [], peers = null, ticket, cierre, tituloHistoria = null } = {}) {
  const link = (src) => enlaceFicha(business.slug, src)
  const items = []
  const t = ticket ?? TICKET_SUGERIDO[business.category] ?? TICKET_DEFAULT
  const c = cierre ?? CIERRE_SUGERIDO[business.category] ?? CIERRE_DEFAULT
  const hace30 = Date.now() - 30 * 864e5
  const ev30 = events.filter((e) => new Date(e.created_at).getTime() >= hace30)
  const vistas = ev30.filter((e) => e.kind === 'view')
  const contactos = ev30.filter((e) => e.kind !== 'view')
  const V = vistas.length

  // 1) Fuga por red social: tu % de visitas por canal vs. el de tu categoría (o del pueblo).
  if (bench && V >= 15) {
    const usarCat = (bench.negocios_categoria || 0) >= 3 && (bench.vistas_categoria || 0) >= 40
    const ref = usarCat ? bench.categoria || {} : bench.pueblo || {}
    const totRef = Object.values(ref).reduce((a, b) => a + b, 0)
    const quien = usarCat ? `en ${business.category} del pueblo` : 'en el pueblo'
    const mios = {}
    for (const e of vistas) { const k = canalDeRef(e.ref); mios[k] = (mios[k] || 0) + 1 }
    let peor = null
    for (const canal of ['facebook', 'instagram', 'google']) {
      const suyo = pct(ref[canal] || 0, totRef)
      const mio = pct(mios[canal] || 0, V)
      const brecha = suyo - mio
      if (totRef >= 20 && suyo >= 6 && brecha >= 5 && (!peor || brecha > peor.brecha)) peor = { canal, suyo, mio, brecha }
    }
    if (peor) {
      const extraSem = Math.max(1, Math.round((V * peor.brecha) / 100 / 4.3))
      const accion = {
        facebook: 'Fija el enlace de tu ficha en tu portada de Facebook y publica cuando más te buscan; pide a tus clientes que te recomienden en los grupos del pueblo.',
        instagram: 'Pon el enlace de tu ficha en tu bio de Instagram y en cada historia con sticker de enlace; etiqueta @enmalinalco.',
        google: 'Agrega el enlace de tu ficha a tu perfil de Google Maps (campo “sitio web”) y usa tu giro exacto en el nombre de tu ficha.',
      }[peor.canal]
      items.push({
        red: peor.canal, tag: NOMBRE_CANAL[peor.canal],
        titulo: 'Tu fuga está aquí.',
        texto: `${NOMBRE_CANAL[peor.canal]} te trae solo el ${peor.mio}% de tus visitas; ${quien} el promedio es ${peor.suyo}%.`,
        accion, impacto: `≈ +${extraSem} visitas por semana`, prio: 90 + peor.brecha,
        metrica: `share:${peor.canal}`, base: peor.mio,
        post: postPorRed(peor.canal, business, link(peor.canal)),
      })
    }
  }

  // 2) Te ven pero no te escriben: tu hora pico contra tu horario y tu tasa contra la categoría.
  if (V >= 10) {
    const mejor = mejorBloque(gridHoras(vistas))
    const pico = { d: mejor.dow, h: mejor.h, s: mejor.suma }
    const hoy = hours.find((x) => x.day_of_week === pico?.d)
    const cerradoEnPico = pico && pico.s >= 3 && (!hoy || hoy.is_closed || (toMin(hoy.close_time) != null && toMin(hoy.close_time) <= pico.h * 60 + 60))
    const miTasa = V > 0 ? contactos.length / V : 0
    const tasaCat = bench && bench.vistas_categoria >= 40 ? bench.contactos_categoria / bench.vistas_categoria : null
    if (cerradoEnPico) {
      const perdidos = Math.max(1, Math.round(pico.s * Math.max(miTasa, tasaCat || 0.08)))
      items.push({
        red: 'whatsapp', tag: 'WhatsApp',
        titulo: 'Te ven, pero no te escriben.',
        texto: `Tu hora pico es el ${DIA_LARGO[pico.d]} de ${pico.h}:00 a ${pico.h + 3}:00 (${pct(pico.s, V)}% de tus visitas) y ${
          !hours.length ? 'no tienes horario publicado: la gente no se arriesga a venir.'
            : !hoy ? `no tienes horario para el ${DIA_LARGO[pico.d]}.`
              : 'a esa hora tu ficha dice “cerrado”.'}`,
        accion: !hours.length ? 'Publica tu horario en tu panel (2 minutos) y activa “pedidos por WhatsApp” para tu hora pico.' : `Extiende tu horario del ${DIA_LARGO[pico.d]} o activa “pedidos por WhatsApp” para esa franja.`,
        impacto: impactoContactos(perdidos, t, c), prio: 85,
        metrica: 'tasa', base: Math.round(miTasa * 1000) / 10,
        post: postPorRed('whatsapp', business, link('whatsapp')),
      })
    } else if (tasaCat && V >= 20 && miTasa < tasaCat * 0.7) {
      const faltan = Math.max(1, Math.round((tasaCat - miTasa) * V))
      items.push({
        red: 'whatsapp', tag: 'WhatsApp',
        titulo: 'Te ven, pero no te escriben.',
        texto: `De cada 100 que te ven, ${Math.round(miTasa * 100)} te contactan; en tu categoría son ${Math.round(tasaCat * 100)}.`,
        accion: business.whatsapp ? tienePrecio(business) ? 'Cambia la foto de la primera posición por la de lo que más vendes: es lo que hace que escriban.' : 'Pon tu precio “desde” y una foto de lo que más vendes en la primera posición: es lo que hace que escriban.' : 'Agrega tu WhatsApp: es el botón que más convierte en el pueblo.',
        impacto: impactoContactos(faltan, t, c), prio: 80,
        metrica: 'tasa', base: Math.round(miTasa * 1000) / 10,
        post: postPorRed('whatsapp', business, link('whatsapp')),
      })
    }
  }

  // 3) Qué historia te trae clientes (atribución) — o la oportunidad de tener una.
  const porHist = {}
  for (const e of ev30) if (e.ref && canalDeRef(e.ref) === 'historias') {
    const k = e.ref; porHist[k] = porHist[k] || { v: 0, c: 0 }
    if (e.kind === 'view') porHist[k].v += 1; else porHist[k].c += 1
  }
  const top = Object.entries(porHist).sort((a, b) => (b[1].v + b[1].c) - (a[1].v + a[1].c))[0]
  if (top && top[1].v >= 3) {
    const slug = top[0].split(':').slice(1).join(':')
    const nombre = (tituloHistoria && tituloHistoria(slug)) || slug.replace(/-/g, ' ')
    items.push({
      red: 'historias', tag: 'Historias',
      titulo: 'Ya sabemos qué te trae clientes.',
      texto: `La historia “${nombre}” te mandó ${top[1].v} visitas${top[1].c ? ` y ${top[1].c} contactos` : ''} este mes.`,
      accion: 'Comparte esa historia en tus redes y pídenos aparecer en la próxima guía de temporada.',
      impacto: 'Tu mejor fuente del mes', prio: 70,
      metrica: 'hist_sem', base: Math.round((Object.values(porHist).reduce((a, x) => a + x.v, 0) / (30 / 7)) * 10) / 10,
      post: `📖 “${nombre}”: la guía de Malinalco donde nos recomiendan. Léela y encuéntranos aquí 👉 ${link('facebook')}`,
    })
  }

  // 4) Competencia: cuánto te falta para rebasar al de arriba en el ranking del mes.
  if (Array.isArray(peers) && peers.length >= 2) {
    const mes = (p) => Math.max(0, (p.view_count || 0) - (p.views_last_month || 0))
    const mio = Math.max(0, (business.view_count || 0) - (business.views_last_month || 0))
    const arriba = peers.map(mes).filter((m) => m > mio).sort((a, b) => a - b)
    if (arriba.length) {
      const falta = arriba[0] - mio + 1
      items.push({
        red: 'competencia', tag: 'Competencia',
        titulo: `Estás a ${falta} ${falta === 1 ? 'visita' : 'visitas'} de subir un lugar.`,
        texto: `Vas en el lugar ${arriba.length + 1} de ${peers.length} de tu categoría este mes.`,
        accion: 'Sube 2 fotos nuevas y comparte tu ficha hoy: es lo que más mueve el ranking en una semana.',
        impacto: arriba.length <= 3 ? 'Top 3 en juego' : 'Ranking en juego', prio: 60,
        metrica: 'vistas_sem', base: Math.round((V / (30 / 7)) * 10) / 10,
        post: postPorRed('facebook', business, link('facebook')),
      })
    }
  }

  items.sort((a, b) => b.prio - a.prio)
  return { items: items.slice(0, 4), vistas: V, conDatos: V >= 10 }
}

// ── 8) Publicación lista para copiar (con enlace que se mide solo) ──────────
export function enlaceFicha(slug, src) {
  const base = `https://enmalinalco.com/negocio/${encodeURIComponent(slug || '')}`
  return src ? `${base}?utm_source=${encodeURIComponent(src)}` : base
}
export function postPorRed(red, business, url) {
  const n = business?.name || 'nuestro negocio'
  const g = (business?.giro || business?.category || '').toLowerCase()
  const precio = business?.precio_desde ? ` desde $${Number(business.precio_desde).toLocaleString('es-MX')}` : ''
  if (red === 'instagram') return `✨ ${n}${g ? ` · ${g}` : ''} en Malinalco${precio}.\nHorarios, ubicación y WhatsApp directo en nuestra ficha de @enmalinalco 👉 ${url}\n#Malinalco #PuebloMágico`
  if (red === 'whatsapp') return `¡Hola! 👋 Ya estamos en la guía oficial de Malinalco. Ahí ves fotos, horarios, cómo llegar${precio ? ' y precios' : ''}, y nos escribes directo: ${url}`
  if (red === 'google') return url
  return `📍 ${n}${g ? ` — ${g}` : ''} en Malinalco${precio}.\nAntes de venir, revisa horarios, fotos y cómo llegar en nuestra ficha de la guía del pueblo. Escríbenos directo por WhatsApp desde ahí 👇\n${url}`
}

// ── 9) Seguimiento: ¿funcionó lo que el Jaguar te recomendó? ─────────────────
// Cada diagnóstico guarda su línea base (diagnostico_seguimiento). A partir de
// 7 días se mide la misma métrica en la ventana desde que se dio el consejo.
const META_INFO = {
  'share:facebook': { label: 'Facebook', unidad: '% de tus visitas', pts: 3 },
  'share:instagram': { label: 'Instagram', unidad: '% de tus visitas', pts: 3 },
  'share:google': { label: 'Google', unidad: '% de tus visitas', pts: 3 },
  tasa: { label: 'Contactos', unidad: ' de cada 100 visitas te escriben', pts: 1 },
  hist_sem: { label: 'Historias', unidad: ' visitas por semana', rel: 0.15 },
  vistas_sem: { label: 'Ranking', unidad: ' visitas por semana', rel: 0.15 },
}
export function medirMetrica(metrica, events = [], desdeMs, hastaMs = Date.now()) {
  const ev = events.filter((e) => { const x = new Date(e.created_at).getTime(); return x >= desdeMs && x <= hastaMs })
  const vistas = ev.filter((e) => e.kind === 'view')
  const semanas = Math.max(1, (hastaMs - desdeMs) / (7 * 864e5))
  if (metrica.startsWith('share:')) {
    const canal = metrica.slice(6)
    return { valor: pct(vistas.filter((e) => canalDeRef(e.ref) === canal).length, vistas.length), n: vistas.length }
  }
  if (metrica === 'tasa') {
    const cs = ev.length - vistas.length
    return { valor: vistas.length ? Math.round((cs / vistas.length) * 1000) / 10 : 0, n: vistas.length }
  }
  if (metrica === 'hist_sem') {
    return { valor: Math.round((vistas.filter((e) => canalDeRef(e.ref) === 'historias').length / semanas) * 10) / 10, n: vistas.length }
  }
  return { valor: Math.round((vistas.length / semanas) * 10) / 10, n: vistas.length }
}
const fmtNum = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10))
export function seguimientoJaguar(abiertos = [], events = [], ahora = Date.now()) {
  const out = []
  for (const s of abiertos) {
    const desde = new Date(s.created_at).getTime()
    const dias = Math.floor((ahora - desde) / 864e5)
    const info = META_INFO[s.metrica] || { label: s.red, unidad: '' }
    if (dias < 7) { out.push({ ...s, estado: 'en_curso', dias, faltan: 7 - dias, info }); continue }
    const m = medirMetrica(s.metrica, events, desde, ahora)
    const base = Number(s.valor_base) || 0
    const delta = m.valor - base
    const mejoro = info.rel ? (delta >= Math.max(1, base * info.rel)) : delta >= (info.pts || 1)
    const estado = m.n < 5 ? 'midiendo' : mejoro ? 'mejoro' : delta < 0 && Math.abs(delta) >= (info.pts || Math.max(1, base * (info.rel || 0.15))) ? 'bajo' : 'igual'
    out.push({ ...s, estado, dias, info, actual: m.valor, delta,
      resumen: info.unidad.startsWith('%')
        ? `${info.label}: de ${fmtNum(base)}% a ${fmtNum(m.valor)}${info.unidad}`
        : `${info.label}: de ${fmtNum(base)} a ${fmtNum(m.valor)}${info.unidad}` })
  }
  return out
}
