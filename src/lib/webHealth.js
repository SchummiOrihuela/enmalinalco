// Chequeo de salud de la WEB (la parte de pagos vive en paymentsHealth.js):
//   1. Las páginas principales abren y no llegan vacías.
//   2. La base de datos entrega los negocios visibles con la llave pública.
//   3. Cada ficha visible abre y su botón de WhatsApp lleva el número correcto con 52.
//   4. El servicio de ingreso (Supabase Auth) responde y acepta correo.
//
// Solo lee: no manda mensajes ni correos a negocios. No infla métricas: las vistas y
// los toques los cuenta el navegador (ContarVista, TrackedLink), y además `UA` cae en esBot().
//
// No detecta: si el número tiene WhatsApp activo, ni si el correo de acceso llega.
import { supabase } from '@/lib/supabaseClient'
import { applyVisible } from '@/lib/visibility'
import { WHATSAPP_REGISTRO } from '@/lib/contacto'

const SITE = 'https://enmalinalco.com'
const UA = 'enmalinalco-revision-bot/1.0'
const PAGINAS = ['/', '/directorio', '/mapa', '/historias', '/login', '/sitemap.xml']
const MX = /^52\d{10}$/

function fail(msg) {
  throw new Error(msg)
}

// Un reintento: un tropiezo de un segundo no amerita despertar a nadie.
async function traer(url, headers = {}) {
  let ultimo
  for (let i = 0; i < 2; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2000))
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, ...headers },
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      })
      if (res.ok) return await res.text()
      ultimo = `respondió ${res.status}`
    } catch (err) {
      ultimo = err?.name === 'TimeoutError' ? 'no respondió en 10 s' : `no se pudo abrir (${err?.message})`
    }
  }
  fail(ultimo)
}

async function check(name, fn) {
  try {
    return { name, ok: true, detail: (await fn()) || 'ok' }
  } catch (err) {
    return { name, ok: false, detail: err?.message || String(err) }
  }
}

// Revisa el HTML ya publicado, a propósito SIN usar enlaceWhatsApp(): si esa función
// se rompe, una revisión que la use daría por bueno el mismo error.
export function revisarWhatsApp(html, guardado) {
  const tel = String(guardado || '').replace(/\D/g, '')
  if (!tel) return 'sin WhatsApp registrado'
  if (tel.length < 10) fail(`el número guardado está incompleto (${tel.length} dígitos)`)
  const enlaces = [...html.matchAll(/href="https:\/\/wa\.me\/(\d*)/g)].map((m) => m[1])
  if (!enlaces.length) fail('la ficha no muestra el botón de WhatsApp')
  const malos = enlaces.filter((n) => !(n.endsWith(tel.slice(-10)) || n === WHATSAPP_REGISTRO))
  if (malos.length) fail('el botón de WhatsApp abre un número distinto al guardado')
  // Número mexicano (10 dígitos, o ya con 52/521): exige lada de país.
  if ((tel.length === 10 || tel.startsWith('52')) && enlaces.some((n) => !MX.test(n))) {
    fail('el botón de WhatsApp sale sin el 52: el mensaje no le llega al negocio')
  }
  return 'WhatsApp correcto'
}

export async function runWebHealth() {
  const paginas = PAGINAS.map((p) =>
    check(`página ${p}`, async () => {
      const html = await traer(SITE + p)
      if (!/<\/(html|urlset)>\s*$/i.test(html) || html.length < 500) fail('abre, pero llega vacía o incompleta')
      return 'abre bien'
    })
  )

  const ingreso = check('ingreso al panel', async () => {
    const txt = await traer(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    })
    if (!JSON.parse(txt).external?.email) fail('el ingreso por correo está apagado en Supabase')
    return 'servicio de ingreso activo'
  })

  const registro = check('WhatsApp de dudas', () => {
    if (WHATSAPP_REGISTRO && !MX.test(WHATSAPP_REGISTRO)) fail('el número de dudas no lleva 52 + 10 dígitos')
  })

  let negocios = []
  const base = await check('base de datos', async () => {
    const { data, error } = await applyVisible(supabase.from('businesses').select('slug, name, whatsapp'))
    if (error) fail(`no respondió: ${error.message}`)
    if (!data.length) fail('no devuelve ningún negocio visible')
    negocios = data
    return `${data.length} negocios visibles`
  })

  // De 5 en 5 para no golpear el sitio cuando haya muchas fichas.
  const fichas = []
  for (let i = 0; i < negocios.length; i += 5) {
    fichas.push(
      ...(await Promise.all(
        negocios.slice(i, i + 5).map((b) =>
          check(`ficha ${b.name}`, async () =>
            `abre bien, ${revisarWhatsApp(await traer(`${SITE}/negocio/${b.slug}`), b.whatsapp)}`
          )
        )
      ))
    )
  }

  const checks = [...(await Promise.all(paginas)), await ingreso, await registro, base, ...fichas]
  const fallas = checks.filter((c) => !c.ok)
  return { ok: fallas.length === 0, fallas, checks, at: new Date().toISOString() }
}
