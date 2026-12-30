// Mi suscripción: GET dice qué se cobra y cuándo; POST abre el portal de Stripe
// (accion "cancelar" va directo a la baja; cualquier otra, al inicio del portal).
import { NextResponse } from 'next/server'
import { negocioPropio } from '@/lib/negocioPropio'
import { suscripcionDe, planDePrecio, terminaEl, abrirPortal } from '@/lib/suscripcion'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_DISPONIBLE = 'No pudimos abrir tu suscripción. Intenta de nuevo o escríbenos por WhatsApp y lo hacemos por ti.'

export async function GET(request) {
  const negocio = await negocioPropio(new URL(request.url).searchParams.get('businessId'))
  if (negocio.error) return NextResponse.json({ error: negocio.error }, { status: negocio.status })
  try {
    const sub = await suscripcionDe(negocio.id)
    if (!sub) return NextResponse.json({ sub: null })
    const item = sub.items.data[0]
    return NextResponse.json({
      sub: {
        ...planDePrecio(item.price),
        periodoHasta: item.current_period_end,
        terminaEl: terminaEl(sub),
        // Con descuento activo el próximo cobro no es el precio de lista.
        monto: sub.discounts?.length ? null : item.price.unit_amount / 100,
        pagoPendiente: sub.status === 'past_due' || sub.status === 'unpaid',
      },
    })
  } catch (err) {
    console.error('suscripcion GET:', err)
    return NextResponse.json({ error: NO_DISPONIBLE }, { status: 502 })
  }
}

export async function POST(request) {
  const { businessId, accion } = await request.json().catch(() => ({}))
  const negocio = await negocioPropio(businessId)
  if (negocio.error) return NextResponse.json({ error: negocio.error }, { status: negocio.status })
  try {
    const sub = await suscripcionDe(negocio.id)
    if (!sub) return NextResponse.json({ error: 'Tu negocio no tiene una suscripción activa.' }, { status: 404 })
    const flujo = accion === 'cancelar' && !terminaEl(sub)
      ? { type: 'subscription_cancel', subscription_cancel: { subscription: sub.id } }
      : undefined
    const origin = request.headers.get('origin') || new URL(request.url).origin
    const { url } = await abrirPortal({ customer: sub.customer, origin, flujo, businessId: negocio.id })
    return NextResponse.json({ url })
  } catch (err) {
    console.error('suscripcion POST:', err)
    return NextResponse.json({ error: NO_DISPONIBLE }, { status: 502 })
  }
}
