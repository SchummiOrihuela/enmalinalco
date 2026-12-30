// Semáforo PÚBLICO de la web (páginas, fichas, WhatsApp, ingreso y base de datos).
// 200 {"ok":true} o 503 {"ok":false}, sin detalles: esos van al log y al correo del cron.
// Lo consulta cada mañana .github/workflows/vigilante.yml desde fuera de Vercel.
import { runWebHealth } from '@/lib/webHealth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const TTL_MS = 10 * 60 * 1000
let cache = null // { ok, at }

export async function GET() {
  const ahora = Date.now()
  if (!cache || ahora - cache.at > TTL_MS) {
    const r = await runWebHealth()
    if (r.ok) console.log(`[health/web] todo en orden (${r.checks.length} revisiones)`)
    else console.error('[health/web] FALLAS:', JSON.stringify(r.fallas))
    cache = { ok: r.ok, at: ahora, total: r.checks.length }
  }
  return Response.json(
    { ok: cache.ok, revisiones: cache.total, checkedAt: new Date(cache.at).toISOString() },
    { status: cache.ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  )
}
