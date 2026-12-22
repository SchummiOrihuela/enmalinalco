// Mapa del sitio dinámico. Incluye la home, las páginas estáticas,
// cada categoría del directorio y la ficha de cada negocio activo.
// Es lo que Google usa para descubrir e indexar todo el sitio.
import { createServerClient } from '@supabase/ssr'
import { CATEGORIAS } from '@/lib/categorias'
import { ARTICULOS } from '@/lib/articulos'
import { applyVisible } from '@/lib/visibility'

const SITE = 'https://enmalinalco.com'

// Cliente de solo lectura, sin cookies (lectura pública anónima).
function readClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { cookies: { getAll: () => [], setAll: () => {} } }
  )
}

export const dynamic = 'force-dynamic'

export default async function sitemap() {
  const now = new Date()

  // Páginas fijas conocidas del sitio.
  const staticPages = [
    { url: `${SITE}/`, changeFrequency: 'daily', priority: 1, lastModified: now },
    { url: `${SITE}/historias`, changeFrequency: 'weekly', priority: 0.8, lastModified: now },
    { url: `${SITE}/directorio`, changeFrequency: 'daily', priority: 0.9, lastModified: now },
    { url: `${SITE}/mapa`, changeFrequency: 'daily', priority: 0.7, lastModified: now },
  ]

  // Una página por artículo del blog ("Historias del pueblo").
  const articlePages = ARTICULOS.map((a) => ({
    url: `${SITE}/historias/${a.slug}`,
    // La última revisión real avisa a Google que vuelva a leer la historia.
    lastModified: a.fechaActualizadoISO || a.fechaISO ? new Date(a.fechaActualizadoISO || a.fechaISO) : now,
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  // Una página por categoría.
  const categoryPages = CATEGORIAS.map((c) => ({
    url: `${SITE}/categoria/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  // Una página por negocio activo.
  let businessPages = []
  try {
    const supabase = readClient()
    const { data } = await applyVisible(
      supabase.from('businesses').select('slug, updated_at')
    )

    businessPages = (data || [])
      .filter((b) => b.slug)
      .map((b) => ({
        url: `${SITE}/negocio/${b.slug}`,
        lastModified: b.updated_at ? new Date(b.updated_at) : now,
        changeFrequency: 'weekly',
        priority: 0.7,
      }))
  } catch {
    // Si Supabase falla, el sitemap sigue sirviendo lo estático.
  }

  return [...staticPages, ...categoryPages, ...articlePages, ...businessPages]
}
