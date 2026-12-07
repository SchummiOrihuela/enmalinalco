// Parámetros de la Checkout Session de Stripe: UNA sola fuente de verdad.
// La usan el botón real (/api/stripe/checkout) y el chequeo diario
// (src/lib/paymentsHealth.js), así el vigilante prueba EXACTAMENTE lo que
// manda el botón. Si alguien agrega un parámetro que Stripe rechaza, el
// chequeo de las 8 am falla y llega el correo.
//
// OJO API Stripe 2026-09-30 (endive): `payment_method_types` ya NO se acepta al
// crear la sesión (400). No lo agregues: los métodos se manejan en el Dashboard
// (métodos dinámicos). Si hace falta limitar, usa `allowed_payment_method_types`.
// https://docs.stripe.com/changelog/endive/2026-09-30/remove-payment-method-types-checkout-sessions
export function buildCheckoutParams({ price, origin, metadata, founderCoupon }) {
  const params = {
    mode: 'subscription',
    line_items: [{ price, quantity: 1 }],
    success_url: `${origin}/dashboard?success=true`,
    cancel_url: `${origin}/dashboard?canceled=true`,
    metadata,
    subscription_data: { metadata },
  }
  // Fundador: 30% de descuento los primeros 3 meses vía cupón de Stripe.
  if (founderCoupon) params.discounts = [{ coupon: founderCoupon }]
  return params
}
