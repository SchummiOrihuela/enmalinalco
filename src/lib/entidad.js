// Entidad del sitio para GEO (Generative Engine Optimization): una sola fuente
// de verdad de "quién es enmalinalco.com", reutilizada en el JSON-LD global
// (layout) y en el autor de cada historia. Las IAs citan más a fuentes con
// una entidad clara, consistente y conectada (sameAs).
export const SITE_URL = 'https://enmalinalco.com'

export const ORG_ID = `${SITE_URL}/#organization`
export const AUTOR_ID = `${SITE_URL}/#autor`

// Perfiles oficiales de la marca: refuerzan la entidad ante Google y las IAs.
// Instagram confirmado por Schummi (dic 2026). Agrega Facebook/Google Business
// solo cuando estén confirmados.
export const SAME_AS = ['https://www.instagram.com/enmalinalco/']

export const organizationLd = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'En Malinalco',
  alternateName: 'enmalinalco.com',
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
  description:
    'Guía local y directorio de negocios de Malinalco, Pueblo Mágico del Estado de México, hecha por gente que vive en el pueblo.',
  areaServed: { '@type': 'Place', name: 'Malinalco, Estado de México, México' },
  founder: { '@id': AUTOR_ID },
  ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
}

export const autorLd = {
  '@type': 'Person',
  '@id': AUTOR_ID,
  name: 'Schummi Orihuela',
  jobTitle: 'Fundador de En Malinalco y anfitrión local',
  description:
    'Anfitrión en Malinalco con 8 años como Superhost y fundador de Cantera y Calma. Escribe las guías desde la experiencia de vivir y recibir visitantes en el pueblo.',
  url: SITE_URL,
  worksFor: { '@id': ORG_ID },
  sameAs: ['https://canteraycalma.com'],
}

export const websiteLd = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: 'En Malinalco',
  inLanguage: 'es-MX',
  publisher: { '@id': ORG_ID },
}

export const entidadGraphLd = {
  '@context': 'https://schema.org',
  '@graph': [organizationLd, autorLd, websiteLd],
}
