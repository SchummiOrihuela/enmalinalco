// Utilidades para sacar coordenadas (lat/lng) de un enlace de Google Maps
// o de cualquier texto que las contenga. Se usa en el navegador (enlaces
// completos) y en el servidor (enlaces cortos que hay que resolver).

export function validCoords(lat, lng) {
  return (
    isFinite(lat) && isFinite(lng) &&
    Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  )
}

// Municipio de Malinalco y alrededores (Chalma, Tenancingo), con margen.
// Todo negocio del directorio cae aquí; lo de fuera es una lectura equivocada.
const ZONA = { latMin: 18.75, latMax: 19.15, lngMin: -99.7, lngMax: -99.25 }

export function enZonaMalinalco(lat, lng) {
  if (lat == null || lng == null || lat === '' || lng === '') return false
  const a = Number(lat), o = Number(lng)
  return a >= ZONA.latMin && a <= ZONA.latMax && o >= ZONA.lngMin && o <= ZONA.lngMax
}

// Reconoce los formatos más comunes de URL de Google Maps.
// El orden importa: primero el pin del lugar (!3d!4d) y el punto buscado;
// "@" es solo el centro de la pantalla de quien compartió el enlace.
export function coordsFromText(text) {
  if (!text) return null
  const s = String(text)
  const patterns = [
    /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/,                   // ...!3d18.9487!4d-99.4939
    /\/(?:search|place)\/(-?\d{1,3}\.\d+)(?:,|%2C)(?:\+|%20|\s)*(-?\d{1,3}\.\d+)/i, // .../search/18.9487,+-99.4939 (pin soltado en el celular)
    /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,                       // .../@18.9487,-99.4939,17z
    /[?&#](?:q|query|ll|center|destination|daddr|sll)=(-?\d{1,3}\.\d+)(?:,|%2C)(?:\+|%20|\s)*(-?\d{1,3}\.\d+)/i,
    /(-?\d{1,3}\.\d{4,}),\s*(-?\d{1,3}\.\d{4,})/,               // par de números sueltos (último recurso)
  ]
  for (const re of patterns) {
    const m = s.match(re)
    if (m) {
      const lat = Number(m[1]), lng = Number(m[2])
      if (validCoords(lat, lng)) return { lat, lng }
    }
  }
  return null
}

// Enlaces acortados que no traen coordenadas: hay que seguir la redirección.
export function isShortMapsLink(url) {
  return /(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)/i.test(url || '')
}
