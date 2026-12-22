// Geografía aproximada de una visita, según las cabeceras del edge de Vercel.
// Sin IP ni dato personal. Vercel codifica acentos y espacios (Hong%20Kong,
// Nicol%C3%A1s%20Romero): aquí se decodifican antes de guardar.
function leer(hdrs, nombre, max) {
  const crudo = hdrs.get(nombre)
  if (!crudo) return null
  let valor = crudo
  try { valor = decodeURIComponent(crudo) } catch { /* mal codificado: se deja igual */ }
  return valor.trim().slice(0, max) || null
}

export function geoDeCabeceras(hdrs) {
  const city = leer(hdrs, 'x-vercel-ip-city', 80)
  return {
    country: leer(hdrs, 'x-vercel-ip-country', 2),
    region: leer(hdrs, 'x-vercel-ip-country-region', 10) || city,
    city,
  }
}
