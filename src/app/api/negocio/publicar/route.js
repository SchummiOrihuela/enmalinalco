// Publica sin cobro una ficha de las cuentas del dueño del proyecto. Cualquier
// otro cliente publica pagando su plan (webhook de Stripe).
import { createClient } from '@/lib/supabaseServer'
import { OWNER_EMAILS, OWNER_PLAN } from '@/lib/plans'
import { negocioPropio } from '@/lib/negocioPropio'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  const { businessId } = await request.json().catch(() => ({}))
  const negocio = await negocioPropio(businessId)
  if (negocio.error) return Response.json({ error: negocio.error }, { status: negocio.status })
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!OWNER_EMAILS.includes((user?.email || '').toLowerCase())) {
    return Response.json({ error: 'Activa un plan para publicar tu ficha' }, { status: 403 })
  }

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/businesses?id=eq.${negocio.id}`, {
    method: 'PATCH',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ plan: OWNER_PLAN, is_active: true }),
  })
  if (!res.ok) {
    console.error('publicar ficha:', res.status)
    return Response.json({ error: 'No se pudo publicar' }, { status: 502 })
  }
  return Response.json({ ok: true })
}
