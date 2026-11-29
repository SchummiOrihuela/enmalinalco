// robots.txt generado por Next. Le dice a Google (y a los buscadores de IA)
// qué pueden rastrear y dónde está el mapa del sitio.
const SITE = 'https://enmalinalco.com'
const PRIVADO = ['/dashboard', '/login', '/auth', '/api']
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'PerplexityBot', 'Perplexity-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'Google-Extended', 'Applebot-Extended', 'CCBot',
]

export default function robots() {
  return {
    rules: [
      // GEO: permiso EXPLÍCITO a los bots de IA (búsqueda y respuestas). Si no
      // pueden leernos, no pueden citarnos ni recomendarnos.
      ...AI_BOTS.map((userAgent) => ({ userAgent, allow: '/', disallow: PRIVADO })),
      {
        userAgent: '*',
        allow: '/',
        // Zonas privadas o sin valor para búsqueda.
        disallow: PRIVADO,
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  }
}
