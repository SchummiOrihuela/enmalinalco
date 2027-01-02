// Iconos "Noche y oro" del correo mensual y del PDF. Los PNG salen de scripts/iconos-oro.mjs.
const SITIO = 'https://enmalinalco.com'

// Los avisos y los orígenes de visita traen un emoji; aquí se cambia por su icono.
const DE_EMOJI = {
  '⚠️': 'baja', '📵': 'whatsapp', '🪫': 'alerta', '🧩': 'ficha',
  '📖': 'historia', '🎟️': 'evento', '🗂️': 'ficha', '🔎': 'buscar', '🏠': 'web', '📱': 'enlace', '🌐': 'buscar', '🔗': 'enlace',
}
const REDES = ['instagram', 'facebook', 'whatsapp', 'ficha', 'contenido']

// Icono de un consejo (por su red), de un origen de visita (por su ref) o de un aviso (por su emoji).
export function nombreIcono({ red, ref, icon, icono } = {}) {
  if (REDES.includes(red)) return red
  const [tipo, slug] = String(ref || '').split(':')
  if (tipo === 'red' && REDES.includes(slug)) return slug
  return DE_EMOJI[icon || icono] || 'enlace'
}

// alt vacío: el texto de al lado ya lo dice, y así nada estorba si el correo bloquea imágenes.
const img = (nombre, lado, sitio) =>
  `<img src="${sitio}/img/iconos-oro/${nombre}.png" width="${lado}" height="${lado}" alt="" style="display:block;width:${lado}px;height:${lado}px;border:0">`

// Icono a la izquierda y texto a la derecha, en tabla: es lo que respeta Outlook.
export function filaIcono(nombre, html, { lado = 38, arriba = false, sitio = SITIO } = {}) {
  const v = arriba ? 'top' : 'middle'
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="width:${lado}px;padding:0 11px 0 0;vertical-align:${v}">${img(nombre, lado, sitio)}</td><td style="vertical-align:${v};color:inherit;font:inherit">${html}</td></tr></table>`
}
