import { NextResponse } from 'next/server';
import { sendOwnerEmail, nuevoClienteEmail, clienteEnGraciaEmail, pagoFallidoEmail, bajaProgramadaEmail, cambioSuscripcionEmail } from '@/lib/notify';
import { DIAS_GRACIA } from '@/lib/plans';
import { getStripe, planDePrecio, terminaEl } from '@/lib/suscripcion';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function updateBusiness(businessId, fields) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/businesses?id=eq.${businessId}`,
    {
      method: 'PATCH',
      headers: {
        apikey: SERVICE_ROLE,
        Authorization: `Bearer ${SERVICE_ROLE}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(fields),
    }
  );
  if (!res.ok) throw new Error(`Supabase PATCH failed: ${res.status}`);
}

// Lee el nombre del negocio (para los avisos por correo). No crítico:
// si falla, devolvemos un marcador y el flujo continúa.
async function getBusinessName(businessId) {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/businesses?id=eq.${businessId}&select=name`,
      {
        headers: { apikey: SERVICE_ROLE, Authorization: `Bearer ${SERVICE_ROLE}` },
      }
    );
    if (!res.ok) return `negocio ${businessId}`;
    const rows = await res.json();
    return rows?.[0]?.name || `negocio ${businessId}`;
  } catch {
    return `negocio ${businessId}`;
  }
}

// Reclama un lugar Fundador de forma atómica (corte duro en 15 lo hace la DB).
// Devuelve el número asignado o null si ya no había cupo.
async function claimFounderSpot(businessId) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/claim_founder_spot`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_ROLE,
      Authorization: `Bearer ${SERVICE_ROLE}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ bid: businessId }),
  });
  if (!res.ok) throw new Error(`claim_founder_spot failed: ${res.status}`);
  return res.json(); // number | null
}

export async function POST(request) {
  const body = await request.text();
  const sig = request.headers.get('stripe-signature');

  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object;
        const { businessId, tier, periodo, founder } = s.metadata || {};
        if (businessId) {
          // Al contratar: activo, con plan y sin periodo de gracia pendiente.
          await updateBusiness(businessId, {
            is_active: true,
            plan: tier,
            grace_until: null,
          });

          if (founder === 'pending') {
            // Reclama el lugar de forma atómica (la DB corta en el cupo máximo).
            // El descuento Fundador (30% x 3 meses) lo maneja el cupón de Stripe.
            await claimFounderSpot(businessId);
          }

          // Aviso al dueño del directorio: tienes un cliente nuevo.
          const nombre = await getBusinessName(businessId);
          const { subject, html } = nuevoClienteEmail({ nombre, tier, periodo });
          await sendOwnerEmail(subject, html);
        }
        break;
      }
      case 'customer.subscription.updated': {
        const sub = event.data.object;
        const antes = event.data.previous_attributes || {};
        const { businessId } = sub.metadata || {};
        if (!businessId) break;

        // Cambio de plan desde el portal. `items` también cambia en cada
        // renovación (fechas), por eso se compara el precio.
        const precio = sub.items.data[0]?.price;
        const precioAntes = antes.items?.data?.[0]?.price?.id;
        if (precioAntes && precio && precioAntes !== precio.id) {
          const { tier, periodo } = planDePrecio(precio);
          if (!tier) throw new Error(`precio desconocido en ${sub.id}: ${precio.id}`);
          await updateBusiness(businessId, { plan: tier });
          const nombre = await getBusinessName(businessId);
          const { subject, html } = cambioSuscripcionEmail({ nombre, texto: `Cambió al plan ${tier}, pago ${periodo}.` });
          await sendOwnerEmail(subject, html);
        }

        // Baja programada: la ficha NO se toca; sigue activa hasta que Stripe
        // mande customer.subscription.deleted al terminar lo pagado. El motivo
        // puede llegar en un segundo evento.
        const fin = terminaEl(sub);
        const cambioFin = 'cancel_at' in antes || 'cancel_at_period_end' in antes;
        const motivoNuevo = !!(antes.cancellation_details && (sub.cancellation_details?.feedback || sub.cancellation_details?.comment));
        if (fin && (cambioFin || motivoNuevo)) {
          const nombre = await getBusinessName(businessId);
          const { subject, html } = bajaProgramadaEmail({
            nombre,
            fin,
            motivo: sub.cancellation_details?.feedback,
            comentario: sub.cancellation_details?.comment,
          });
          await sendOwnerEmail(subject, html);
        } else if (!fin && cambioFin && sub.status !== 'canceled') {
          const nombre = await getBusinessName(businessId);
          const { subject, html } = cambioSuscripcionEmail({ nombre, texto: 'Había cancelado y reactivó su plan. Se queda.' });
          await sendOwnerEmail(subject, html);
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        const { businessId } = sub.metadata || {};
        if (businessId) {
          // NO ocultamos de golpe. Marcamos periodo de gracia: la ficha sigue
          // visible (ver src/lib/visibility.js) hasta grace_until, y al vencer
          // se oculta sola, sin cron. is_active=false refleja que ya no paga.
          const graciaHasta = new Date(
            Date.now() + DIAS_GRACIA * 24 * 60 * 60 * 1000
          ).toISOString();
          await updateBusiness(businessId, {
            is_active: false,
            grace_until: graciaHasta,
          });

          // Aviso al dueño: suscripción cancelada, cliente en gracia.
          const nombre = await getBusinessName(businessId);
          const { subject, html } = clienteEnGraciaEmail({
            nombre,
            graciaHasta,
          });
          await sendOwnerEmail(subject, html);
        }
        break;
      }
      case 'invoice.payment_failed': {
        // Solo avisamos (no tocamos la ficha): Stripe reintenta el cobro y, si
        // al final cancela, llega customer.subscription.deleted → periodo de gracia.
        const inv = event.data.object;
        const meta =
          inv.parent?.subscription_details?.metadata ||
          inv.subscription_details?.metadata ||
          {};
        const nombre = meta.businessId
          ? await getBusinessName(meta.businessId)
          : inv.customer_name || inv.customer_email || 'cliente sin identificar';
        const { subject, html } = pagoFallidoEmail({
          nombre,
          monto: ((inv.amount_due || 0) / 100).toFixed(2),
          intento: inv.attempt_count,
          siguienteIntento: inv.next_payment_attempt,
          factura: inv.hosted_invoice_url,
        });
        await sendOwnerEmail(subject, html);
        break;
      }
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook handler error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
