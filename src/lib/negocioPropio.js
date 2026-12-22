import { createClient } from '@/lib/supabaseServer'

// Solo el dueño con sesión, y solo para SU negocio. Devuelve { id } o
// { error, status } listo para responder.
export async function negocioPropio(businessId) {
  if (typeof businessId !== 'string' || !businessId) return { error: 'Falta el negocio', status: 400 }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Inicia sesión para administrar tu plan', status: 401 }
  const { data } = await supabase
    .from('businesses')
    .select('id')
    .eq('id', businessId)
    .eq('owner_id', user.id)
    .maybeSingle()
  return data ? { id: data.id } : { error: 'Ese negocio no es tuyo', status: 403 }
}
