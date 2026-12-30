// Suscripción de un negocio en Stripe (solo servidor): precios, portal de
// clientes y la suscripción vigente. Lo comparten checkout, portal, webhook y
// el chequeo diario, para que todos hablen de los mismos precios.
import Stripe from 'stripe'
import { PLANS } from '@/lib/plans'

// Init perezoso: `next build` no debe exigir STRIPE_SECRET_KEY.
let _stripe
export function getStripe() {
  return (_stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY))
}

export const PRICE_ENV = {
  malinalli: 'STRIPE_PRICE_MALINALLI',
  cuauhtli: 'STRIPE_PRICE_CUAUHTLI',
  ocelotl: 'STRIPE_PRICE_OCELOTL',
}
export const TIERS = Object.keys(PLANS)

// Los precios anuales se buscan por `lookup_key` (ej. "malinalli_anual"), así
// no hacen falta más variables de entorno.
export const lookupAnual = (tier) => `${tier}_anual`

export async function precioAnualStripe(tier) {
  const { data } = await getStripe().prices.list({ lookup_keys: [lookupAnual(tier)], active: true, limit: 1 })
  return data[0] || null
}

export async function idDePrecio(tier, periodo) {
  if (!TIERS.includes(tier)) return null
  if (periodo === 'anual') return (await precioAnualStripe(tier))?.id || null
  return process.env[PRICE_ENV[tier]] || null
}

// Precio de Stripe → { tier, periodo }. tier null si no es uno de los nuestros.
export function planDePrecio(price) {
  const periodo = price?.recurring?.interval === 'year' ? 'anual' : 'mensual'
  const tier = TIERS.find((t) => price?.lookup_key === lookupAnual(t) || price?.id === process.env[PRICE_ENV[t]]) || null
  return { tier, periodo }
}

// Fecha (unix) en que termina si el cliente ya canceló; null si sigue renovando.
export function terminaEl(sub) {
  if (sub.cancel_at) return sub.cancel_at
  return sub.cancel_at_period_end ? sub.items.data[0]?.current_period_end ?? null : null
}

const VIGENTES = ['active', 'trialing', 'past_due', 'unpaid']

// Suscripción vigente del negocio (la más reciente) o null.
// La búsqueda de Stripe tarda (normalmente menos de un minuto) en incluir una
// suscripción nueva; por eso también se revisa la lista de la última hora. Sin
// esto, quien acaba de pagar vería "no tienes ningún cobro" y podría pagar dos veces.
export async function suscripcionDe(businessId) {
  const { subscriptions } = getStripe()
  const [busqueda, recientes] = await Promise.all([
    subscriptions.search({ query: `metadata['businessId']:'${businessId}'`, limit: 20 }),
    subscriptions.list({ created: { gte: Math.floor(Date.now() / 1000) - 3600 }, limit: 100 }),
  ])
  // La lista va primero: si una sale en las dos, su versión es la más fresca.
  const vistas = new Map()
  for (const s of [...recientes.data, ...busqueda.data]) {
    if (s.metadata?.businessId === businessId && !vistas.has(s.id)) vistas.set(s.id, s)
  }
  return [...vistas.values()].filter((s) => VIGENTES.includes(s.status)).sort((a, b) => b.created - a.created)[0] || null
}

// Configuración del portal de clientes, marcada con metadata.uso = "panel".
export async function configPortal() {
  const { data } = await getStripe().billingPortal.configurations.list({ active: true, limit: 100 })
  return data.find((c) => c.metadata?.uso === 'panel') || null
}

// Abre el portal. `flujo` lleva directo a una acción (cancelar, cambiar plan).
export async function abrirPortal({ customer, origin, flujo, businessId }) {
  const config = await configPortal()
  if (!config) throw new Error('Falta la configuración del portal de Stripe (metadata.uso=panel)')
  const regreso = `${origin}/dashboard?negocio=${businessId}#planes`
  return getStripe().billingPortal.sessions.create({
    customer: typeof customer === 'string' ? customer : customer.id,
    configuration: config.id,
    locale: 'es-419',
    return_url: regreso,
    ...(flujo && {
      flow_data: { ...flujo, after_completion: { type: 'redirect', redirect: { return_url: regreso } } },
    }),
  })
}
