// Miniatura de una foto de negocio con el optimizador de Next (/_next/image).
// Solo para dominios declarados en next.config.mjs → images.remotePatterns; los demás
// regresan la foto original, porque el optimizador los rechaza.
const HOSTS = new Set(['gxazwahgmxqjzulylmnd.supabase.co', 'www.canteraycalma.com'])

// `ancho` debe ser uno de los tamaños de Next: 256 (lista) o 828 (detalle).
export function miniatura(url, ancho = 256) {
  if (!url) return null
  try {
    if (!HOSTS.has(new URL(url).hostname)) return url
  } catch {
    return url
  }
  return `/_next/image?url=${encodeURIComponent(url)}&w=${ancho}&q=75`
}
