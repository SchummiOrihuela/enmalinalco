// Evita textos GRITADOS en el directorio. Solo actúa si el texto viene
// mayoritariamente en mayúsculas; si el dueño escribe bien, no se toca.

const MINUSCULAS = new Set(['de', 'del', 'y', 'e', 'en', 'a', 'con', 'por', 'para', 'o', 'u', 'al'])

function estaGritado(t) {
  const letras = (t || '').replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '')
  if (letras.length < 4) return false
  const mayus = letras.replace(/[^A-ZÁÉÍÓÚÜÑ]/g, '').length
  return mayus / letras.length > 0.6
}

// Para nombres: "CONSULTORIO MÉDICO DR GALLARDO" → "Consultorio Médico Dr Gallardo"
export function nombreBonito(t) {
  if (!t || !estaGritado(t)) return t
  return t.toLowerCase().split(/(\s+)/).map((w, i) => {
    if (/^\s+$/.test(w) || (i > 0 && MINUSCULAS.has(w))) return w
    return w.charAt(0).toUpperCase() + w.slice(1)
  }).join('')
}

// Para descripciones: mayúscula al inicio de cada oración.
export function textoBonito(t) {
  if (!t || !estaGritado(t)) return t
  return t.toLowerCase().replace(/(^\s*|[.!?¡¿]\s+)([a-záéíóúüñ])/g, (m, p, c) => p + c.toUpperCase())
}

// Precio visible de la ficha: el campo precio_desde; si falta, se lee de la descripción
// ("Noche desde $1,500"). Lo usan la ficha pública y la vista previa del panel.
export function precioFicha(precioDesde, descripcion) {
  if (Number(precioDesde) > 0) return `$${Number(precioDesde).toLocaleString('es-MX')}`
  const m = (descripcion || '').match(/desde\s*\$\s?([\d.,]+)/i)
  return m ? `$${m[1].replace(/[.,]$/, '')}` : null
}
