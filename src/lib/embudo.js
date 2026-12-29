// Embudo de registro: en qué paso se atoran los negocios entre "Registra tu
// negocio" y el pago. Cada paso va a la tabla `embudo` (vía /api/embudo) y a GA4.
//
// Sin datos personales: solo un id aleatorio por navegador. OJO al leerlo: si el
// dueño abre el enlace del correo en OTRO navegador, cuenta como visitante nuevo.
// Por eso se compara cuántos llegan a cada paso, no el recorrido de una persona.
export const PASOS = [
  'demanda',        // abrió la ventana de demanda (detalle = giro)
  'interes',        // tocó "Registra tu negocio" / "Para negocios"
  'plan',           // tocó "Elegir plan" (detalle = plan)
  'login',          // abrió /login
  'enlace',         // pidió su enlace de acceso
  'enlace_fallido', // abrió el enlace pero no pudo entrar
  'panel',          // entró a su panel
  'ficha',          // creó su ficha
  'pago_inicio',    // abrió el pago (detalle = plan)
  'pagado',         // regresó de Stripe con el pago hecho
  'duda',           // abrió una duda del WhatsApp flotante (detalle = cuál)
  'whatsapp',       // tocó "Escríbenos" (detalle = última duda abierta)
  'interno',        // navegador del equipo: el resumen lo excluye completo
]

const K_ID = 'em_visitante'
const K_NO = 'em_no_medir'

// Deja de medir este navegador (equipo o cliente que ya paga).
export function noMedir() {
  try { localStorage.setItem(K_NO, '1') } catch { /* modo privado */ }
}

// Registra un paso, una sola vez por sesión. Nunca rompe la página.
export function registrarPaso(paso, detalle = '') {
  try {
    if (localStorage.getItem(K_NO)) return
    const visto = `em_paso:${paso}:${detalle}`
    if (sessionStorage.getItem(visto)) return
    sessionStorage.setItem(visto, '1')

    let visitante = localStorage.getItem(K_ID)
    if (!visitante) {
      visitante = crypto.randomUUID()
      localStorage.setItem(K_ID, visitante)
    }
    if (paso !== 'interno' && typeof window.gtag === 'function') {
      window.gtag('event', `registro_${paso}`, detalle ? { detalle } : {})
    }
    navigator.sendBeacon(
      '/api/embudo',
      new Blob([JSON.stringify({ visitante, paso, detalle })], { type: 'application/json' })
    )
  } catch {
    /* medir nunca rompe el registro */
  }
}
