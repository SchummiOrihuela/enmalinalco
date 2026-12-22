// Chequeo de salud del flujo de pagos (Stripe + webhook + Supabase).
//
// La idea: no esperar a que un negocio nos diga "no pude pagar". Probamos
// NUESTRO flujo completo, no solo que Stripe esté arriba:
//   1. Variables de entorno críticas presentes.
//   2. La cuenta de Stripe puede cobrar (charges_enabled) y depositar.
//   3. Los 3 precios mensuales y los 3 anuales existen y cuestan lo que dice plans.js,
//      y el portal de clientes permite cancelar.
//   4. El cupón Fundadores sigue válido (si la promo está activa).
//   5. Hay un webhook habilitado hacia /api/webhooks/stripe con los eventos necesarios.
//   6. Stripe no tiene entregas de webhook fallidas en las últimas 72 h.
//   7. Se puede crear una sesión de checkout REAL (se expira de inmediato, nadie paga).
//   8. Supabase responde con el service role (el webhook lo necesita para activar fichas).
//
// Modo "ligero" (para monitores externos cada 5 min): solo 1–4 y 8, sin crear
// sesiones ni listar eventos, para no ensuciar Stripe ni gastar cuota.
import { PLANS, FOUNDERS } from '@/lib/plans'
import { buildCheckoutParams } from '@/lib/checkoutParams'
import { getStripe, TIERS, PRICE_ENV, precioAnualStripe, lookupAnual, configPortal } from '@/lib/suscripcion'

const WEBHOOK_PATH = '/api/webhooks/stripe'
export const WEBHOOK_EVENTS = [
  'checkout.session.completed',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.payment_failed',
]
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://enmalinalco.com'

// Corre una verificación y la convierte en {name, ok, detail} sin lanzar.
async function check(name, fn) {
  try {
    const detail = await fn()
    return { name, ok: true, detail: detail || 'ok' }
  } catch (err) {
    return { name, ok: false, detail: err?.message || String(err) }
  }
}

function fail(msg) {
  throw new Error(msg)
}

export async function runPaymentsHealth({ deep = true } = {}) {
  const checks = []

  // 1) Variables de entorno.
  const required = [
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    ...Object.values(PRICE_ENV),
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
  ]
  if (FOUNDERS.active) required.push('STRIPE_FOUNDER_COUPON')
  checks.push(
    await check('env', () => {
      const missing = required.filter((k) => !process.env[k])
      if (missing.length) fail(`faltan variables: ${missing.join(', ')}`)
      const key = process.env.STRIPE_SECRET_KEY
      if (process.env.VERCEL_ENV === 'production' && !/^(sk|rk)_live_/.test(key)) {
        fail('STRIPE_SECRET_KEY no es una llave live en producción')
      }
      return `${required.length} variables presentes`
    })
  )
  // Sin llave de Stripe no tiene caso seguir con lo demás de Stripe.
  if (!process.env.STRIPE_SECRET_KEY) return resumen(checks)

  const stripe = getStripe()

  // 2) Cuenta: ¿puede cobrar y depositar?
  checks.push(
    await check('cuenta', async () => {
      const acct = await stripe.accounts.retrieveCurrent()
      if (!acct.charges_enabled) fail('la cuenta de Stripe NO puede cobrar (charges_enabled=false)')
      if (!acct.payouts_enabled) fail('la cuenta de Stripe NO puede depositar (payouts_enabled=false)')
      const r = acct.requirements || {}
      if (r.disabled_reason) fail(`Stripe restringió la cuenta: ${r.disabled_reason}`)
      if (r.past_due?.length) fail(`Stripe pide datos VENCIDOS: ${r.past_due.join(', ')}`)
      const due = r.currently_due || []
      return due.length
        ? `activa, pero Stripe pide datos: ${due.join(', ')}`
        : `cobros y depósitos activos (${acct.id})`
    })
  )

  // 3) Precios.
  for (const tier of TIERS) {
    checks.push(
      await check(`precio:${tier}`, async () => {
        const id = process.env[PRICE_ENV[tier]]
        if (!id) fail(`${PRICE_ENV[tier]} vacía`)
        const p = await stripe.prices.retrieve(id)
        if (!p.active) fail(`precio ${id} está INACTIVO en Stripe`)
        if (p.currency !== 'mxn') fail(`precio ${id} en ${p.currency}, se esperaba mxn`)
        if (p.recurring?.interval !== 'month') fail(`precio ${id} no es mensual`)
        const esperado = Math.round((PLANS[tier]?.price || 0) * 100)
        if (esperado && p.unit_amount !== esperado) {
          fail(`precio ${id} cobra $${p.unit_amount / 100} pero plans.js dice $${esperado / 100}`)
        }
        return `$${p.unit_amount / 100} MXN/mes`
      })
    )
    checks.push(
      await check(`precio_anual:${tier}`, async () => {
        const p = await precioAnualStripe(tier)
        if (!p) fail(`no hay precio activo con lookup_key ${lookupAnual(tier)}`)
        if (p.currency !== 'mxn' || p.recurring?.interval !== 'year') fail(`precio ${p.id} no es anual en MXN`)
        if (p.unit_amount !== PLANS[tier].priceAnual * 100) {
          fail(`precio ${p.id} cobra $${p.unit_amount / 100} pero plans.js dice $${PLANS[tier].priceAnual}`)
        }
        return `$${p.unit_amount / 100} MXN/año`
      })
    )
  }

  // Portal de clientes: sin él nadie puede cancelar ni cambiar de plan.
  checks.push(
    await check('portal', async () => {
      const c = await configPortal()
      if (!c) fail('no hay configuración del portal con metadata.uso=panel')
      if (!c.features.subscription_cancel.enabled) fail(`el portal ${c.id} no permite cancelar`)
      if (!c.features.subscription_update.enabled) fail(`el portal ${c.id} no permite cambiar de plan`)
      return `${c.id} permite cancelar y cambiar de plan`
    })
  )

  // 4) Cupón Fundadores.
  if (FOUNDERS.active) {
    checks.push(
      await check('cupon_fundadores', async () => {
        const c = await stripe.coupons.retrieve(process.env.STRIPE_FOUNDER_COUPON)
        if (!c.valid) fail(`cupón ${c.id} ya NO es válido (vencido o agotado)`)
        return `${c.percent_off}% × ${c.duration_in_months ?? '?'} meses`
      })
    )
  }

  // 8) Supabase (lo usa el webhook para activar la ficha tras el pago).
  checks.push(
    await check('supabase', async () => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/businesses?select=id&limit=1`,
        {
          headers: {
            apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          },
          cache: 'no-store',
        }
      )
      if (!res.ok) fail(`Supabase respondió ${res.status}`)
      return 'responde'
    })
  )

  if (!deep) return resumen(checks)

  // 5) Webhook configurado y habilitado.
  checks.push(
    await check('webhook', async () => {
      const { data } = await stripe.webhookEndpoints.list({ limit: 100 })
      const nuestros = data.filter((w) => {
        try {
          return new URL(w.url).pathname === WEBHOOK_PATH
        } catch {
          return false
        }
      })
      if (!nuestros.length) fail(`no hay ningún webhook apuntando a ${WEBHOOK_PATH}`)
      const activo = nuestros.find((w) => w.status === 'enabled')
      if (!activo) fail(`el webhook ${nuestros[0].url} está DESHABILITADO en Stripe`)
      const ev = activo.enabled_events || []
      const faltan = ev.includes('*') ? [] : WEBHOOK_EVENTS.filter((e) => !ev.includes(e))
      if (faltan.length) fail(`al webhook le faltan eventos: ${faltan.join(', ')}`)
      return `${activo.url} habilitado`
    })
  )

  // 6) Entregas fallidas recientes (Stripe reintenta hasta 3 días).
  checks.push(
    await check('entregas_webhook', async () => {
      const desde = Math.floor(Date.now() / 1000) - 72 * 3600
      const { data } = await stripe.events.list({
        delivery_success: false,
        created: { gte: desde },
        limit: 20,
      })
      const relevantes = data.filter((e) => WEBHOOK_EVENTS.includes(e.type))
      if (relevantes.length) {
        fail(
          `${relevantes.length} evento(s) de pago sin entregar a tu web en 72 h: ` +
            relevantes.map((e) => `${e.type} ${e.id}`).join('; ')
        )
      }
      return 'sin entregas fallidas en 72 h'
    })
  )

  // 7) Checkout real de punta a punta (se expira al instante).
  checks.push(
    await check('checkout', async () => {
      // Mismos parámetros que el botón real (buildCheckoutParams).
      const params = buildCheckoutParams({
        price: process.env.STRIPE_PRICE_MALINALLI,
        origin: SITE,
        metadata: { healthcheck: '1' },
        founderCoupon: FOUNDERS.active ? process.env.STRIPE_FOUNDER_COUPON : undefined,
      })
      const s = await stripe.checkout.sessions.create(params)
      if (!s.url) fail('Stripe creó la sesión pero sin link de pago')
      try {
        await stripe.checkout.sessions.expire(s.id)
      } catch {
        // No crítico: la sesión expira sola en 24 h.
      }
      return 'link de pago generado y expirado'
    })
  )

  return resumen(checks)
}

function resumen(checks) {
  const fallas = checks.filter((c) => !c.ok)
  return { ok: fallas.length === 0, fallas, checks, at: new Date().toISOString() }
}

// Correo de alerta (HTML simple, apto para clientes de correo).
export function alertaPagosEmail(result) {
  const hora = new Date(result.at).toLocaleString('es-MX', {
    timeZone: 'America/Mexico_City',
  })
  const filas = result.checks
    .map(
      (c) =>
        `<tr><td style="padding:4px 8px">${c.ok ? '✅' : '❌'}</td>` +
        `<td style="padding:4px 8px"><strong>${c.name}</strong></td>` +
        `<td style="padding:4px 8px">${escapar(c.detail)}</td></tr>`
    )
    .join('')
  return {
    subject: `🚨 Pagos en riesgo en enmalinalco.com (${result.fallas.length} falla${result.fallas.length === 1 ? '' : 's'})`,
    html: `<p><strong>El chequeo de pagos encontró problemas</strong> (${hora}, hora CDMX).
Mientras esto siga así, es posible que los negocios no puedan contratar o que su ficha no se active al pagar.</p>
<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${filas}</table>
<p>Dónde mirar: Stripe → Developers → Webhooks / Logs, y Vercel → Logs.</p>`,
  }
}

function escapar(s) {
  return String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])
}
