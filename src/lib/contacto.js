// Contacto público de En Malinalco para negocios que quieren registrarse.
// WhatsApp en formato internacional, solo dígitos (52 + 10 dígitos).
// Vacío = el botón de dudas ofrece el correo en su lugar.
export const WHATSAPP_REGISTRO = '525562513258'
export const CORREO_SOPORTE = 'soporte@enmalinalco.com'

// wa.me exige el número con lada de país. En el panel se guardan 10 dígitos
// ("55 1234 5678"): sin el 52, el botón abriría un número de otro país.
export function numeroWhatsApp(valor) {
  const n = String(valor || '').replace(/\D/g, '')
  if (n.length === 10) return `52${n}`
  if (n.length === 13 && n.startsWith('521')) return `52${n.slice(3)}`
  return n
}

export function enlaceWhatsApp(valor, texto) {
  return `https://wa.me/${numeroWhatsApp(valor)}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
}
