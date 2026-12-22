// Registra la vista de una ficha. La llama <ContarVista> desde el navegador
// cuando hay señal de persona (gesto o 5 s a la vista). No cuenta robots
// declarados ni las visitas del propio dueño.
import { createClient } from '@/lib/supabaseServer'
import { esBot } from '@/lib/bots'
import { geoDeCabeceras } from '@/lib/geoVisita'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }
  const id = typeof body?.id === 'string' ? body.id : ''
  if (!UUID_RE.test(id)) return Response.json({ ok: false }, { status: 400 })
  if (esBot(request.headers.get('user-agent'))) return Response.json({ ok: true })

  const ref = typeof body?.ref === 'string' ? body.ref.slice(0, 80) : null
  const { country, region, city } = geoDeCabeceras(request.headers)

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: propio } = await supabase
        .from('businesses').select('id').eq('id', id).eq('owner_id', user.id).maybeSingle()
      if (propio) return Response.json({ ok: true })
    }
    const { error } = await supabase.rpc('track_view', {
      bid: id, p_ref: ref, p_country: country, p_region: region, p_city: city,
    })
    if (error) {
      console.error('track_view', error.message)
      return Response.json({ ok: false })
    }
  } catch {
    // El conteo nunca debe molestar al visitante.
    return Response.json({ ok: false })
  }
  return Response.json({ ok: true })
}
