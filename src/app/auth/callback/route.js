import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabaseServer'

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // Enlace vencido o ya usado: Supabase regresa con ?error= y sin code.
  let fallo = !code

  const supabase = await createClient()
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    fallo = !!error
  }

  if (fallo) {
    // Antes caía en /login sin explicación. Si ya tenía sesión, sigue a su panel.
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.redirect(`${origin}/login?enlace=fallido`)
  }

  return NextResponse.redirect(`${origin}/dashboard`)
}
