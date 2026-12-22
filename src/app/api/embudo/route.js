// Guarda un paso del embudo de registro (ver src/lib/embudo.js). Escribe con
// service role: la tabla `embudo` no se expone a anon ni a authenticated.
import { esBot } from '@/lib/bots'
import { PASOS } from '@/lib/embudo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DETALLE_RE = /^[a-z0-9_-]{0,40}$/

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }
  const { visitante, paso, detalle = '' } = body || {}
  if (
    typeof visitante !== 'string' || !UUID_RE.test(visitante) ||
    !PASOS.includes(paso) ||
    typeof detalle !== 'string' || !DETALLE_RE.test(detalle)
  ) {
    return Response.json({ ok: false }, { status: 400 })
  }
  if (esBot(request.headers.get('user-agent'))) return Response.json({ ok: true })
  // Las vistas previas de Vercel usan la misma base: no deben ensuciar el conteo.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return Response.json({ ok: true })

  try {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/embudo`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ visitante, paso, detalle: detalle || null }),
    })
    if (!res.ok) console.error('embudo: Supabase respondió', res.status)
    return Response.json({ ok: res.ok })
  } catch (err) {
    console.error('embudo:', err.message)
    return Response.json({ ok: false })
  }
}
