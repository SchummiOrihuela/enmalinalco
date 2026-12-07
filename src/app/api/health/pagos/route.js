// Semáforo PÚBLICO de pagos para monitores externos (UptimeRobot, Better Stack).
// Responde 200 {"ok":true} si se puede cobrar, 503 {"ok":false} si no.
// No expone detalles (eso solo va en el cron protegido y en el correo).
//
// Modo ligero: no crea sesiones de checkout ni lista eventos. El resultado se
// guarda 10 min en memoria para que un monitor cada 5 min no gaste cuota de Stripe.
import { runPaymentsHealth } from '@/lib/paymentsHealth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TTL_MS = 10 * 60 * 1000
let cache = null // { ok, at }

export async function GET() {
  const ahora = Date.now()
  if (!cache || ahora - cache.at > TTL_MS) {
    const r = await runPaymentsHealth({ deep: false })
    if (!r.ok) console.error('[health/pagos] FALLAS:', JSON.stringify(r.fallas))
    cache = { ok: r.ok, at: ahora }
  }
  return Response.json(
    { ok: cache.ok, checkedAt: new Date(cache.at).toISOString() },
    { status: cache.ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  )
}
