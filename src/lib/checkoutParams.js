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
//
// El texto junto al botón de pagar dice cuánto se cobra, cada cuánto y cómo se
// cancela (art. 76 Bis, fracc. VIII, Ley Federal de Protección al Consumidor).
const AVISO = {
  mensual: 'Se renueva cada mes hasta que canceles. Cancelas cuando quieras desde tu panel y tu ficha sigue visible hasta terminar lo que ya pagaste.',
  anual: 'Pagas una vez y cubres 12 meses. Se renueva cada año hasta que canceles. Cancelas cuando quieras desde tu panel: no hay reembolso de los meses restantes y tu ficha sigue visible hasta terminar el año pagado.',
}

export function buildCheckoutParams({ price, periodo = 'mensual', origin, metadata, founderCoupon }) {
  // Con varios negocios en la cuenta, se regresa al que se estaba pagando.
  const cual = metadata?.businessId ? `&negocio=${metadata.businessId}` : ''
  const params = {
    mode: 'subscription',
    line_items: [{ price, quantity: 1 }],
    success_url: `${origin}/dashboard?success=true${cual}`,
    cancel_url: `${origin}/dashboard?canceled=true${cual}`,
    metadata,
    subscription_data: { metadata },
    custom_text: { submit: { message: AVISO[periodo] } },
  }
  // Fundador: 30% de descuento los primeros 3 meses vía cupón de Stripe.
  if (founderCoupon) params.discounts = [{ coupon: founderCoupon }]
  return params
}
