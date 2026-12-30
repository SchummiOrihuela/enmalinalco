import { NextResponse } from 'next/server';
import { FOUNDERS, PERIODOS } from '@/lib/plans';
import { buildCheckoutParams } from '@/lib/checkoutParams';
import { negocioPropio } from '@/lib/negocioPropio';
import { getStripe, idDePrecio, suscripcionDe, planDePrecio, abrirPortal } from '@/lib/suscripcion';

// ¿Queda cupo Fundador? Consulta el conteo real con el service role.
// (El lugar se RECLAMA de forma atómica en el webhook al confirmarse el pago;
//  aquí solo decidimos si aplicar el descuento Fundador.)
async function founderSpotAvailable() {
  if (!FOUNDERS.active) return false;
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/businesses?founder=eq.true&select=id`,
      {
        headers: {
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          Prefer: 'count=exact',
        },
      }
    );
    const range = res.headers.get('content-range') || '';
    const taken = parseInt(range.split('/')[1], 10);
    if (Number.isNaN(taken)) return false;
    return taken < FOUNDERS.cupos;
  } catch {
    return false;
  }
}

// Lleva al portal de Stripe a confirmar el cambio. Al subir de plan se cobra la
// diferencia; al bajar (o pasar de anual a mensual) aplica al terminar lo pagado.
async function cambiarPlan({ actual, price, periodo, origin, businessId }) {
  const item = actual.items.data[0];
  const descuento = actual.discounts?.length > 0;
  if (descuento && periodo === 'anual' && planDePrecio(item.price).periodo === 'mensual') {
    return { error: 'Hoy tienes tu precio Fundadores, que no se suma con el pago anual. Cuando terminen esos meses te cambias aquí mismo. Si lo quieres antes, escríbenos.' };
  }
  const flujo = item.price.id === price || actual.status !== 'active' ? undefined : {
    type: 'subscription_update_confirm',
    subscription_update_confirm: { subscription: actual.id, items: [{ id: item.id, price, quantity: 1 }] },
  };
  const { url } = await abrirPortal({ customer: actual.customer, origin, flujo, businessId });
  return { url, cambio: true };
}

export async function POST(request) {
  try {
    const { tier, businessId, periodo = 'mensual' } = await request.json();

    const price = PERIODOS.includes(periodo) ? await idDePrecio(tier, periodo) : null;
    if (!price) {
      return NextResponse.json({ error: 'Ese plan no está disponible' }, { status: 400 });
    }

    // Antes cualquiera podía abrir un checkout sin negocio ligado (pasó el
    // 21-nov-2026): si alguien lo pagaba, Stripe cobraba y el webhook no tenía
    // ficha que activar.
    const negocio = await negocioPropio(businessId);
    if (negocio.error) {
      return NextResponse.json({ error: negocio.error }, { status: negocio.status });
    }

    const origin = request.headers.get('origin') || 'http://localhost:3000';

    // Si ya paga, se CAMBIA su suscripción; un checkout nuevo le cobraría dos.
    const actual = await suscripcionDe(negocio.id);
    if (actual) return NextResponse.json(await cambiarPlan({ actual, price, periodo, origin, businessId: negocio.id }));

    // Elegibilidad Fundador: pago mensual (el anual ya trae su descuento),
    // tiers elegibles y si aún hay cupo.
    const isFounder =
      periodo === 'mensual' && FOUNDERS.tiers.includes(tier) && (await founderSpotAvailable());

    const meta = { businessId, tier, periodo, founder: isFounder ? 'pending' : '' };

    // Fundador: el cupón (30% × 3 meses) se crea una vez en Stripe y su id va en
    // STRIPE_FOUNDER_COUPON. Parámetros compartidos con el chequeo diario.
    const sessionParams = buildCheckoutParams({
      price,
      periodo,
      origin,
      metadata: meta,
      founderCoupon: isFounder ? process.env.STRIPE_FOUNDER_COUPON : undefined,
    });

    const session = await getStripe().checkout.sessions.create(sessionParams);

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err);
    return NextResponse.json({ error: 'No pudimos abrir el pago. Intenta de nuevo o escríbenos por WhatsApp.' }, { status: 500 });
  }
}
