// Botón "Entrar a mi panel" del correo de acceso.
//
// A diferencia de /auth/callback (que exige el mismo navegador donde se pidió),
// aquí el enlace trae `token_hash` y sirve en cualquier equipo.
//
// GET no gasta el enlace: solo muestra una página que se envía sola por POST.
// Así los filtros que abren los enlaces del correo (p. ej. Safe Links de
// Outlook) no lo consumen antes que el cliente. Es HTML propio, sin el layout,
// para que el token nunca llegue a Google Analytics.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabaseServer'

export const dynamic = 'force-dynamic'

const TOKEN_RE = /^[A-Za-z0-9_-]{20,200}$/

const fallido = (origin) => NextResponse.redirect(`${origin}/login?enlace=fallido`, 303)

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const token = searchParams.get('token_hash') || ''
  if (!TOKEN_RE.test(token)) return fallido(origin)

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Entrando a tu panel…</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1C3B28;color:#F3EEE4;font-family:Arial,Helvetica,sans-serif;text-align:center}
p{font:italic 26px Georgia,serif;margin:0 0 22px}
button{padding:16px 34px;border:0;border-radius:12px;background:#DCB24A;color:#1B1409;font-size:17px;font-weight:bold;cursor:pointer}
</style>
</head>
<body>
<form method="post" action="/auth/entrar">
<input type="hidden" name="token_hash" value="${token}">
<p>Abriendo tu panel…</p>
<button type="submit">Entrar a mi panel</button>
</form>
<script>if(!navigator.webdriver)document.forms[0].submit()</script>
</body>
</html>`

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex',
    },
  })
}

export async function POST(request) {
  const { origin } = new URL(request.url)
  const form = await request.formData().catch(() => null)
  const token = String(form?.get('token_hash') || '')

  const supabase = await createClient()
  if (TOKEN_RE.test(token)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: token, type: 'email' })
    if (!error) return NextResponse.redirect(`${origin}/dashboard`, 303)
  }

  // Enlace ya usado o vencido: si ya tenía sesión, sigue a su panel.
  const { data: { user } } = await supabase.auth.getUser()
  return user ? NextResponse.redirect(`${origin}/dashboard`, 303) : fallido(origin)
}
