// Avisos por correo al dueño del directorio (soporte@enmalinalco.com).
//
// Usa Resend por su API REST (sin SDK). Si RESEND_API_KEY no está
// configurada, no hace nada y no rompe el flujo: los avisos simplemente
// quedan "apagados" hasta que se configure.
//
// Variables de entorno:
//   RESEND_API_KEY   — clave de Resend (obligatoria para enviar)
//   NOTIFY_FROM       — remitente verificado, ej. "En Malinalco <avisos@send.enmalinalco.com>"
//   NOTIFY_TO         — destinatario, por defecto soporte@enmalinalco.com

const RESEND_API_KEY = process.env.RESEND_API_KEY
const NOTIFY_FROM = process.env.NOTIFY_FROM || 'En Malinalco <avisos@enmalinalco.com>'
const NOTIFY_TO = process.env.NOTIFY_TO || 'soporte@enmalinalco.com'

export async function sendOwnerEmail(subject, html) {
  if (!RESEND_API_KEY) {
    console.log('[notify] RESEND_API_KEY ausente, aviso omitido:', subject)
    return
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: NOTIFY_FROM, to: NOTIFY_TO, subject, html }),
    })
    if (!res.ok) {
      console.error('[notify] Resend falló:', res.status, await res.text())
    }
  } catch (err) {
    // Nunca dejamos que un fallo de aviso tumbe el webhook de pago.
    console.error('[notify] Error enviando aviso:', err.message)
  }
}

export function nuevoClienteEmail({ nombre, tier, periodo }) {
  return {
    subject: `🎉 Nuevo cliente en el directorio: ${nombre}`,
    html: `<p>¡Felicidades! Un negocio acaba de contratar.</p>
<ul>
  <li><strong>Negocio:</strong> ${nombre}</li>
  <li><strong>Plan:</strong> ${tier || 'sin especificar'}${periodo ? ` (pago ${periodo})` : ''}</li>
  <li><strong>Fecha:</strong> ${new Date().toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })}</li>
</ul>
<p>Ya aparece activo en enmalinalco.com.</p>`,
  }
}

export function clienteEnGraciaEmail({ nombre, graciaHasta }) {
  const fecha = new Date(graciaHasta).toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    day: 'numeric',
    month: 'long',
  })
  return {
    subject: `⚠️ Suscripción cancelada: ${nombre} (en periodo de gracia)`,
    html: `<p>Se canceló la suscripción de un negocio. <strong>No desapareció del directorio:</strong> sigue visible durante el periodo de gracia.</p>
<ul>
  <li><strong>Negocio:</strong> ${nombre}</li>
  <li><strong>Visible hasta:</strong> ${fecha}</li>
</ul>
<p>Si no renueva antes de esa fecha, su ficha se ocultará automáticamente. Buen momento para contactarlo.</p>`,
  }
}

const MOTIVOS = {
  too_expensive: 'Le parece caro',
  missing_features: 'Le falta algo',
  switched_service: 'Se cambió a otro servicio',
  unused: 'No lo usa',
  customer_service: 'La atención',
  too_complex: 'Le pareció complicado',
  low_quality: 'La calidad',
  other: 'Otro',
}
const escapar = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// El cliente canceló desde su panel: sigue activo hasta terminar lo pagado.
export function bajaProgramadaEmail({ nombre, fin, motivo, comentario }) {
  const fecha = new Date(fin * 1000).toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', year: 'numeric',
  })
  return {
    subject: `⚠️ ${nombre} canceló su plan (activo hasta el ${fecha})`,
    html: `<p>Un negocio canceló desde su panel. Ya no se le cobra y <strong>su ficha sigue visible hasta el ${fecha}</strong>.</p>
<ul>
  <li><strong>Negocio:</strong> ${escapar(nombre)}</li>
  <li><strong>Motivo:</strong> ${motivo ? MOTIVOS[motivo] || escapar(motivo) : 'no lo dijo'}</li>
  ${comentario ? `<li><strong>Comentario:</strong> ${escapar(comentario)}</li>` : ''}
</ul>
<p>Todavía puede reactivarlo desde su panel con un toque.</p>`,
  }
}

export function cambioSuscripcionEmail({ nombre, texto }) {
  return {
    subject: `🔄 Cambio de suscripción: ${nombre}`,
    html: `<p><strong>${escapar(nombre)}</strong>: ${escapar(texto)}</p>`,
  }
}

// Revisión diaria (cron payments-health): `web` y `pagos` son los resultados de
// runWebHealth y runPaymentsHealth. Primero lo que falla, luego lo que sí está bien.
export function alertaRevisionEmail({ web, pagos }) {
  const fallas = [...web.fallas, ...pagos.fallas]
  const bien = [...web.checks, ...pagos.checks].filter((c) => c.ok)
  const hora = new Date(web.at).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })
  const lista = (cs) => cs.map((c) => `<li><strong>${escapar(c.name)}</strong>: ${escapar(c.detail)}</li>`).join('')
  return {
    subject: `🚨 enmalinalco.com: ${fallas.length} falla${fallas.length === 1 ? '' : 's'} en la revisión diaria`,
    html: `<p>La revisión de las ${hora} (hora de México) encontró esto:</p>
<ul>${lista(fallas)}</ul>
${pagos.ok ? '' : '<p>Mientras fallen los pagos, es posible que los negocios no puedan contratar o que su ficha no se active. Mira Stripe → Developers → Webhooks / Logs.</p>'}
<p>Lo que sí está bien:</p>
<ul>${lista(bien)}</ul>`,
  }
}

// Resumen mensual Ocēlōtl (cron monthly-report): lo que no salió bien.
export function fallaResumenEmail(fallas) {
  return {
    subject: `🚨 Resumen mensual: ${fallas.length} falla${fallas.length === 1 ? '' : 's'}`,
    html: `<p>El resumen mensual de los negocios Ocēlōtl tuvo problemas:</p>
<ul>${fallas.map((f) => `<li>${escapar(f)}</li>`).join('')}</ul>`,
  }
}

// Cobro rechazado (tarjeta vencida, sin fondos…). Stripe reintenta
// solo, pero si nadie le avisa al negocio, termina en cancelación silenciosa.
export function pagoFallidoEmail({ nombre, monto, intento, siguienteIntento, factura }) {
  const prox = siguienteIntento
    ? new Date(siguienteIntento * 1000).toLocaleDateString('es-MX', {
        timeZone: 'America/Mexico_City',
        day: 'numeric',
        month: 'long',
      })
    : null
  return {
    subject: `💳 Cobro rechazado: ${nombre}`,
    html: `<p>Stripe no pudo cobrar la suscripción de un negocio.</p>
<ul>
  <li><strong>Negocio:</strong> ${nombre}</li>
  <li><strong>Monto:</strong> $${monto} MXN</li>
  <li><strong>Intento:</strong> ${intento || 1}</li>
  <li><strong>Siguiente reintento:</strong> ${prox || 'sin reintento programado'}</li>
</ul>
${factura ? `<p>Link para que pague o actualice su tarjeta: <a href="${factura}">${factura}</a></p>` : ''}
<p>Mándale un WhatsApp hoy: la mayoría de los rechazos son tarjeta vencida y se arreglan en 2 minutos.</p>`,
  }
}
