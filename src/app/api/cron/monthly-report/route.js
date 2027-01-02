// Reporte mensual por correo para negocios Ocēlōtl (beneficio del plan).
// Lo dispara Vercel Cron (ver vercel.json) el día 1 de cada mes. Al final
// hace el "corte mensual" (snapshot) para reiniciar el "▲ vs. mes pasado"
// de TODOS los negocios, así que es también el rollover mensual del panel.
//
// Seguridad: Vercel agrega el header Authorization: Bearer ${CRON_SECRET}
// cuando CRON_SECRET está configurada. Rechazamos si no coincide.
//
// Requiere: CRON_SECRET, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY.
import { enviarReporteMensual } from '@/lib/email'
import { roiEstimado, valorEnClaro, mesCerrado, recomendaciones, tasaContacto, diagnosticoJaguar, seguimientoJaguar } from '@/lib/insights'
import { ARTICULOS } from '@/lib/articulos'
import { sendOwnerEmail, fallaResumenEmail } from '@/lib/notify'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY

const sb = (path, init = {}) =>
  fetch(`${URL}${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_ROLE,
      Authorization: `Bearer ${SERVICE_ROLE}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })

const mes = (total, last) => (last === null || last === undefined ? 0 : (total || 0) - last)

export async function GET(request) {
  const auth = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }
  if (!SERVICE_ROLE || !URL) {
    return Response.json({ ok: false, error: 'missing_supabase_config' }, { status: 503 })
  }

  const { mes: nombreMes } = mesCerrado()

  // 1) Promedio de vistas DEL MES por categoría (para la comparativa), sobre activos.
  const avgByCat = {}
  try {
    const res = await sb('/rest/v1/businesses?is_active=eq.true&select=category,view_count,views_last_month')
    const all = res.ok ? await res.json() : []
    const acc = {}
    for (const b of all) {
      const k = b.category || ''
      acc[k] = acc[k] || { sum: 0, n: 0 }
      acc[k].sum += mes(b.view_count, b.views_last_month)
      acc[k].n += 1
    }
    for (const k of Object.keys(acc)) avgByCat[k] = { avg: acc[k].sum / acc[k].n, n: acc[k].n }
  } catch { /* sin comparativa si falla */ }

  // 2) Negocios Ocēlōtl activos (destinatarios).
  const cols = [
    'id', 'name', 'slug', 'giro', 'precio_desde', 'owner_id', 'category', 'plan',
    'whatsapp', 'instagram', 'facebook', 'description', 'address', 'maps_url',
    'view_count', 'views_last_month',
    'whatsapp_clicks', 'whatsapp_clicks_last_month',
    'phone_clicks', 'phone_clicks_last_month',
    'maps_clicks', 'maps_clicks_last_month',
    'instagram_clicks', 'instagram_clicks_last_month',
    'facebook_clicks', 'facebook_clicks_last_month',
  ].join(',')
  const listRes = await sb(`/rest/v1/businesses?plan=eq.ocelotl&is_active=eq.true&select=${cols}`)
  if (!listRes.ok) {
    return Response.json({ ok: false, error: 'query_failed', detail: await listRes.text() }, { status: 502 })
  }
  const negocios = await listRes.json()

  let sent = 0, skipped = 0, failed = 0
  const fallas = []

  for (const b of negocios) {
    try {
      // Email del dueño (vive en auth.users; se obtiene con service role).
      let email = null
      if (b.owner_id) {
        const uRes = await sb(`/auth/v1/admin/users/${b.owner_id}`)
        if (uRes.ok) email = (await uRes.json())?.email || null
      }
      if (!email) { skipped++; fallas.push(`${b.name}: la cuenta no tiene correo`); continue }

      const cat = avgByCat[b.category || '']
      let comparativa = null
      if (cat && cat.n >= 3 && cat.avg >= 10) {
        const pct = Math.round((mes(b.view_count, b.views_last_month) - cat.avg) / cat.avg * 100)
        if (pct >= 5) comparativa = `En ${nombreMes}, tu ficha recibió ${pct}% más vistas que el promedio de ${b.category} en el pueblo.`
        else if (pct <= -5) comparativa = `En ${nombreMes}, tu ficha recibió ${Math.abs(pct)}% menos vistas que el promedio de ${b.category}. Sumar fotos o una mención suele ayudar.`
        else comparativa = `En ${nombreMes}, tus vistas fueron parecidas al promedio de ${b.category} en el pueblo.`
      }

      // Valor estimado (ROI) y recomendaciones del mes (Fase 1).
      const valor = valorEnClaro(roiEstimado(b))
      // Diagnóstico del Jaguar + "¿funcionó?" (mismo motor que el panel).
      let diagnostico = [], logros = []
      try {
        const desde = new Date(Date.now() - 90 * 864e5).toISOString()
        const [evR, hrR, bnR, pR, sgR] = await Promise.all([
          sb(`/rest/v1/events?business_id=eq.${b.id}&es_bot=eq.false&created_at=gte.${desde}&select=kind,ref,created_at&limit=5000`),
          sb(`/rest/v1/business_hours?business_id=eq.${b.id}&select=day_of_week,open_time,close_time,is_closed`),
          sb('/rest/v1/rpc/canales_benchmark', { method: 'POST', body: JSON.stringify({ p_category: b.category || '' }) }),
          sb(`/rest/v1/businesses?is_active=eq.true&category=eq.${encodeURIComponent(b.category || '')}&select=view_count,views_last_month`),
          sb(`/rest/v1/diagnostico_seguimiento?business_id=eq.${b.id}&select=id,red,metrica,valor_base,accion,created_at,cerrado_at,valor_final&order=created_at.desc&limit=40`),
        ])
        const malas = [evR, hrR, bnR, pR, sgR].filter((x) => !x.ok).map((x) => x.status)
        if (malas.length) fallas.push(`${b.name}: el diagnóstico salió incompleto (error ${malas.join(', ')})`)
        const ev = evR.ok ? await evR.json() : []
        const dg = diagnosticoJaguar({
          business: b, events: ev, bench: bnR.ok ? await bnR.json() : null,
          hours: hrR.ok ? await hrR.json() : [], peers: pR.ok ? await pR.json() : null,
          tituloHistoria: (sl) => ARTICULOS.find((a) => a.slug === sl)?.titulo,
        })
        // Se lee el día 1: "este mes" sería el que empieza, no el que se está contando.
        const enMes = (x) => x.replace(/este mes/g, `en ${nombreMes}`)
        diagnostico = dg.items.map(({ tag, titulo, texto, accion, impacto, post }) => ({ tag, titulo, texto: enMes(texto), accion, impacto, post }))
        const seg = sgR.ok ? await sgR.json() : []
        const hace35 = Date.now() - 35 * 864e5
        logros = [
          ...seguimientoJaguar(seg.filter((x) => !x.cerrado_at), ev).filter((x) => x.estado === 'mejoro').map((x) => `${x.resumen} en ${x.dias} días`),
          ...seg.filter((x) => x.cerrado_at && new Date(x.cerrado_at).getTime() >= hace35 && Number(x.valor_final) > Number(x.valor_base))
            .map((x) => `${x.accion} (${Math.round(Number(x.valor_base) * 10) / 10} → ${Math.round(Number(x.valor_final) * 10) / 10})`),
        ]
      } catch (e) { console.error('[monthly-report] diagnóstico', b.id, e?.message) }

      const recos = recomendaciones({ business: b, tasa: tasaContacto(b) }, 3)
        .map((r) => ({ red: r.red, text: r.text }))

      await enviarReporteMensual({
        email,
        negocio: b.name,
        stats: {
          vistas: { total: b.view_count || 0, mes: mes(b.view_count, b.views_last_month) },
          valor,
          recomendaciones: recos,
          contactos: [
            { icono: 'whatsapp', label: 'Tocaron tu botón de WhatsApp', total: b.whatsapp_clicks || 0, mes: mes(b.whatsapp_clicks, b.whatsapp_clicks_last_month) },
            { icono: 'telefono', label: 'Tocaron para llamarte', total: b.phone_clicks || 0, mes: mes(b.phone_clicks, b.phone_clicks_last_month) },
            { icono: 'ruta', label: 'Pidieron cómo llegar', total: b.maps_clicks || 0, mes: mes(b.maps_clicks, b.maps_clicks_last_month) },
            { icono: 'instagram', label: 'Abrieron tu Instagram', total: b.instagram_clicks || 0, mes: mes(b.instagram_clicks, b.instagram_clicks_last_month) },
            { icono: 'facebook', label: 'Abrieron tu Facebook', total: b.facebook_clicks || 0, mes: mes(b.facebook_clicks, b.facebook_clicks_last_month) },
          ],
          comparativa,
          diagnostico,
          logros,
        },
      })
      sent++
    } catch (err) {
      failed++
      fallas.push(`${b.name}: no se envió (${err?.message})`)
      console.error('[monthly-report] fallo con negocio', b.id, err?.message)
    }
  }

  // 3) Corte mensual para TODOS: reinicia el "▲ vs. mes pasado" del panel.
  let snapshot = 'ok'
  try {
    const snapRes = await sb('/rest/v1/rpc/snapshot_monthly_views', { method: 'POST', body: '{}' })
    if (!snapRes.ok) snapshot = `error ${snapRes.status}`
  } catch (err) {
    snapshot = `error ${err?.message}`
  }

  if (snapshot !== 'ok') fallas.push(`Corte mensual: ${snapshot}`)
  if (fallas.length) {
    console.error('[monthly-report] FALLAS:', JSON.stringify(fallas))
    const { subject, html } = fallaResumenEmail(fallas)
    await sendOwnerEmail(subject, html)
  }

  return Response.json({ ok: fallas.length === 0, ocelotl: negocios.length, sent, skipped, failed, snapshot })
}
