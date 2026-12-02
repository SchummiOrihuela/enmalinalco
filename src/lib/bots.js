// Detección de robots (buscadores, previsualizadores de enlaces, monitores y
// navegadores automatizados). Sus visitas NO cuentan: inflaban las vistas, bajaban
// la tasa de contacto y metían "Virginia", "Oregón" o "Singapur" (centros de datos)
// en "¿De dónde vienen?". Conservador: ante la duda, se cuenta.
const BOT_RE = /bot\b|bot[/;)\s-]|crawl|spider|slurp|mediapartners|facebookexternalhit|facebookcatalog|meta-externalagent|embedly|quora link preview|vkshare|whatsapp\/|telegrambot|discordbot|skypeuripreview|bingpreview|lighthouse|pagespeed|gtmetrix|pingdom|uptime|statuscake|headlesschrome|phantomjs|puppeteer|playwright|python-requests|python-urllib|aiohttp|httpx|go-http-client|okhttp|curl\/|wget|java\/|libwww|axios|node-fetch|undici|scrapy|ahrefs|semrush|mj12|dotbot|petalbot|bytespider|gptbot|chatgpt|oai-searchbot|claudebot|claude-web|anthropic|perplexity|ccbot|amazonbot|applebot|yandex|baidu|duckduckbot|sogou|exabot|seznam|google-extended|googleother|google-inspectiontool|storebot|adsbot|feedfetcher|vercel-screenshot|vercelbot/i

export function esBot(userAgent) {
  const ua = String(userAgent || '').trim()
  if (!ua) return true // sin user-agent: casi siempre un script
  return BOT_RE.test(ua)
}
