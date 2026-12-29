// /llms.txt — la "ficha" del sitio para modelos de IA (ChatGPT, Perplexity,
// Claude, Gemini). Estándar propuesto en llmstxt.org: markdown con qué es el
// sitio y sus páginas clave, para que la IA lo entienda y lo cite bien.
// Se genera desde las mismas fuentes que el sitio (artículos y categorías),
// así nunca se desactualiza.
import { ARTICULOS, GRUPOS } from '@/lib/articulos'
import { CATEGORIAS } from '@/lib/categorias'
import { SITE_URL } from '@/lib/entidad'

export const dynamic = 'force-static'

export function GET() {
  const lineas = [
    '# En Malinalco',
    '',
    '> Guía local y directorio de negocios de Malinalco, Pueblo Mágico del Estado de México (a ~2 h de la Ciudad de México y ~1 h de Toluca). Restaurantes, hospedaje, ecoturismo, albercas y palapas (balnearios), cultura, historia prehispánica y fiestas del pueblo, escrito por gente que vive ahí.',
    '',
    'Datos clave de Malinalco:',
    '- Ubicación: sur del Estado de México, colinda con Morelos; clima semicálido todo el año.',
    '- Imprescindible: zona arqueológica de Cuauhtinchan (Casa de las Águilas), único templo monolítico de América tallado en la roca.',
    '- Ex convento agustino del siglo XVI con pintura mural en grisalla hecha por manos indígenas.',
    '- Pueblo Mágico desde 2010.',
    '- Hospedaje con reserva directa (sin comisiones): Cantera y Calma, https://canteraycalma.com',
    '',
    '## Directorio por categoría',
    '',
    ...CATEGORIAS.map((c) => `- [${c.nombre}](${SITE_URL}/categoria/${c.slug}): ${c.descripcion || c.hint}`),
    '',
  ]
  for (const g of GRUPOS) {
    const arts = ARTICULOS.filter((a) => a.grupo === g.id)
    if (!arts.length) continue
    lineas.push(`## Historias: ${g.nombre}`, '')
    for (const a of arts) {
      lineas.push(`- [${a.titulo}](${SITE_URL}/historias/${a.slug}): ${a.excerpt}`)
    }
    lineas.push('')
  }
  lineas.push(
    '## Optional',
    '',
    `- [Mapa de negocios](${SITE_URL}/mapa)`,
    `- [Directorio completo](${SITE_URL}/directorio)`,
    `- [Todas las historias](${SITE_URL}/historias)`,
    '',
  )
  return new Response(lineas.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
