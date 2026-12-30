// Deja una foto lista para el cubo `business-photos` (solo JPG/PNG/WEBP, máx. 2 MB).
// Las fotos de celular suelen pesar más: en vez de rechazarlas, se reducen en el navegador.
export const MAX_BYTES = 2 * 1024 * 1024
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

const aBlob = (canvas, calidad) => new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', calidad))

async function reducir(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode() // falla si el archivo está dañado
    // Cada vuelta baja tamaño y calidad; casi siempre basta la primera.
    for (const [lado, calidad] of [[2000, 0.85], [1800, 0.75], [1400, 0.7]]) {
      const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.naturalWidth * k))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * k))
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff' // JPG no tiene transparencia: sin esto saldría negra
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const blob = await aBlob(canvas, calidad)
      if (blob && blob.size <= MAX_BYTES) return blob
    }
    return null
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

// → { archivo, ext } o { error }
export async function prepararFoto(file) {
  if (!EXT[file.type]) return { error: 'formato no admitido (usa JPG, PNG o WEBP)' }
  if (file.size <= MAX_BYTES) return { archivo: file, ext: EXT[file.type] }
  const archivo = await reducir(file)
  return archivo ? { archivo, ext: 'jpg' } : { error: 'no se pudo leer; puede estar dañada' }
}
