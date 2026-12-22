'use client'
import { useEffect, useState } from 'react'
import { PLANS, FOUNDERS, precioFundador, fmtPrecio } from '@/lib/plans'
import { createClient } from '@/lib/supabaseBrowser'
import { registrarPaso } from '@/lib/embudo'
import { K_CORREO, mensajeAcceso } from '@/lib/acceso'
import Link from 'next/link'

const ENLACE = {
  padding: 0, border: 'none', background: 'none', font: 'inherit',
  color: 'var(--verde)', textDecoration: 'underline', cursor: 'pointer',
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [error, setError] = useState(null)
  const [planElegido, setPlanElegido] = useState(null)
  const [planKey, setPlanKey] = useState(null)
  const [anual, setAnual] = useState(false)
  const supabase = createClient()

  // Si viene de elegir un plan en la portada, se lo confirmamos.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('enlace') === 'fallido') {
      registrarPaso('enlace_fallido')
      setError('Ese enlace no funcionó: ya se usó o venció. Escribe tu correo y te enviamos uno nuevo.') // eslint-disable-line react-hooks/set-state-in-effect
    } else {
      registrarPaso('login')
    }
    // La portada ya envió el correo: aquí solo falta el código.
    if (params.get('paso') === 'codigo') {
      try {
        const c = sessionStorage.getItem(K_CORREO)
        if (c) {
          setEmail(c)
          setEnviado(true)
        }
      } catch { /* modo privado */ }
    }
    const k = params.get('plan')
    if (k && PLANS[k]) {
      setPlanElegido(PLANS[k])
      setPlanKey(k)
      const esAnual = params.get('periodo') === 'anual'
      setAnual(esAnual)
      try {
        localStorage.setItem('em_plan_elegido', k)
        localStorage.setItem('em_periodo_elegido', esAnual ? 'anual' : 'mensual')
      } catch { /* modo privado */ }
    }
  }, [])

  async function handleLogin() {
    if (ocupado) return
    setError(null)
    setAviso(null)
    setOcupado(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    setOcupado(false)
    if (error) setError(mensajeAcceso(error))
    else {
      registrarPaso('enlace')
      if (enviado) setAviso('Listo, te enviamos otro correo. Usa el más reciente.')
      setEnviado(true)
    }
  }

  async function handleCodigo(e) {
    e.preventDefault()
    if (ocupado) return
    setError(null)
    setAviso(null)
    setOcupado(true)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: codigo, type: 'email' })
    if (error) {
      setOcupado(false)
      setError(mensajeAcceso(error))
      registrarPaso('enlace_fallido', 'codigo')
      return
    }
    try { sessionStorage.removeItem(K_CORREO) } catch { /* modo privado */ }
    window.location.assign('/dashboard')
  }

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--parch)',
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      padding: '24px',
      transition: 'background .4s ease',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '420px',
        background: 'var(--surf)',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 4px 16px rgba(27,20,9,0.09), 0 12px 40px rgba(27,20,9,0.07)',
      }}>
        {/* Header */}
        <div style={{ background: 'var(--selva)', padding: '28px 40px', textAlign: 'center' }}>
          <span style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: '26px',
            color: '#F2EDE3',
            letterSpacing: '-0.01em',
          }}>
            en<em style={{ color: 'var(--verde-lt)', fontStyle: 'italic' }}>malinalco</em>
          </span>
        </div>

        {/* Body */}
        <div style={{ padding: '40px' }}>
          {enviado ? (
            <div style={{ textAlign: 'center' }}>
              <h1 style={{
                margin: '0 0 12px',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '26px',
                fontWeight: 400,
                color: 'var(--ink)',
                lineHeight: 1.2,
              }}>
                Revisa tu <em style={{ color: 'var(--verde)', fontStyle: 'italic' }}>correo</em>
              </h1>
              <p style={{ margin: '0 0 22px', fontSize: '15px', lineHeight: 1.65, color: 'var(--ink)', opacity: 0.75 }}>
                Lo enviamos a <strong style={{ overflowWrap: 'anywhere' }}>{email}</strong>. Toca el botón del correo o escribe aquí el código que trae.
              </p>
              <form onSubmit={handleCodigo}>
                <input
                  aria-label="Código del correo"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Tu código"
                  maxLength={10}
                  value={codigo}
                  onChange={(e) => { setCodigo(e.target.value.replace(/\D/g, '')); setError(null) }}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    fontSize: '24px',
                    fontWeight: 700,
                    letterSpacing: codigo ? '0.25em' : 'normal',
                    textAlign: 'center',
                    fontFamily: 'inherit',
                    color: 'var(--ink)',
                    background: 'var(--parch)',
                    border: '1.5px solid rgba(220,178,74,0.7)',
                    borderRadius: '14px',
                    marginBottom: '14px',
                  }}
                />
                <button
                  type="submit"
                  disabled={ocupado || codigo.length < 6}
                  style={{
                    width: '100%',
                    padding: '14px 24px',
                    fontSize: '15px',
                    fontWeight: 600,
                    fontFamily: 'inherit',
                    color: 'var(--parch)',
                    background: 'var(--ink)',
                    border: 'none',
                    borderRadius: '9999px',
                    cursor: 'pointer',
                    opacity: ocupado || codigo.length < 6 ? 0.45 : 1,
                  }}
                >
                  {ocupado ? 'Un momento…' : 'Entrar a mi panel'}
                </button>
              </form>
              <div role="status">
                {error && <p style={{ margin: '16px 0 0', fontSize: '14px', color: 'var(--terra)' }}>{error}</p>}
                {aviso && <p style={{ margin: '16px 0 0', fontSize: '14px', color: 'var(--verde)' }}>{aviso}</p>}
              </div>
              <p style={{ margin: '20px 0 0', fontSize: '14px', lineHeight: 1.7, color: 'var(--ink)' }}>
                <span style={{ opacity: 0.7 }}>¿No llega? Revisa spam o </span>
                <button type="button" onClick={handleLogin} disabled={ocupado} style={ENLACE}>envíalo de nuevo</button>
                <span style={{ opacity: 0.7 }}>. </span>
                <button type="button" onClick={() => { setEnviado(false); setCodigo(''); setError(null); setAviso(null) }} style={ENLACE}>Cambiar correo</button>
              </p>
            </div>
          ) : (
            <>
              <h1 style={{
                margin: '0 0 8px',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '28px',
                fontWeight: 400,
                color: 'var(--ink)',
                lineHeight: 1.2,
              }}>
                Bienvenido a <em style={{ color: 'var(--verde)', fontStyle: 'italic' }}>enmalinalco</em>
              </h1>
              <p style={{ margin: '0 0 28px', fontSize: '15px', lineHeight: 1.6, color: 'var(--ink)', opacity: 0.55 }}>
                Escribe tu correo y te enviamos tu acceso al panel. ¿Es tu primera vez? Tu cuenta se crea sola — sin contraseñas que recordar.
              </p>
              {planElegido && (
                <div style={{ margin: '0 0 18px', padding: '14px 16px', borderRadius: 12, background: 'rgba(220,178,74,0.14)', border: '1px solid rgba(220,178,74,0.35)', color: 'var(--ink)' }}>
                  <div style={{ fontSize: 13, opacity: 0.7 }}>Elegiste</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', margin: '2px 0 4px' }}>
                    <strong style={{ fontSize: 18 }}>{planElegido.name}</strong>
                    {anual ? (
                      <strong style={{ fontSize: 20, color: 'var(--verde)' }}>${fmtPrecio(planElegido.priceAnual)}<span style={{ fontSize: 13, fontWeight: 400, color: 'var(--ink)', opacity: 0.7 }}> al año</span></strong>
                    ) : FOUNDERS.active ? (
                      <>
                        <span style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: 14 }}>${planElegido.price}</span>
                        <strong style={{ fontSize: 20, color: 'var(--verde)' }}>${fmtPrecio(precioFundador(planKey))}</strong>
                        <span style={{ fontSize: 13, opacity: 0.7 }}>/mes</span>
                      </>
                    ) : (
                      <strong style={{ fontSize: 18 }}>${planElegido.price}/mes</strong>
                    )}
                  </div>
                  {anual && (
                    <div style={{ fontSize: 13, fontWeight: 700 }}>
                      Pagas 10 meses y recibes 12. Cancelas cuando quieras desde tu panel.
                    </div>
                  )}
                  {FOUNDERS.active && !anual && (
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#9A7419' }}>
                      🌵 Precio Fundadores: −{FOUNDERS.descuento}% tus primeros {FOUNDERS.mesesDescuento} meses (mientras haya cupo). Luego ${planElegido.price}/mes. Sin permanencia.
                    </div>
                  )}
                  <div style={{ fontSize: 13, marginTop: 6, opacity: 0.8 }}>
                    Incluye el reporte Ojo de Jaguar <strong>{planElegido.reporte}</strong>: {planElegido.reporteDesc}. <Link href="/#ojo-ejemplo" style={{ color: 'var(--verde)' }}>Ver ejemplo</Link>
                  </div>
                </div>
              )}

              <ol style={{ margin: '0 0 22px', paddingLeft: 20, fontSize: 14, lineHeight: 1.6, color: 'var(--ink)', opacity: 0.75 }}>
                <li>Te enviamos un correo con tu botón y tu código de acceso.</li>
                <li>Entras y armas tu ficha con la guía paso a paso (~10 min).</li>
                <li>Activas tu plan con pago seguro{FOUNDERS.active && !anual ? ', ya con tu descuento Fundadores' : ''}.</li>
                <li>Tu ficha queda visible al instante en el directorio.</li>
              </ol>

              <input
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                style={{
                  width: '100%',
                  padding: '14px 16px',
                  fontSize: '15px',
                  fontFamily: 'inherit',
                  color: 'var(--ink)',
                  background: 'var(--parch)',
                  border: '1.5px solid rgba(128,128,128,0.25)',
                  borderRadius: '9999px',
                  outline: 'none',
                  marginBottom: '14px',
                }}
              />

              <button
                onClick={handleLogin}
                disabled={ocupado}
                style={{
                  width: '100%',
                  padding: '14px 24px',
                  fontSize: '15px',
                  fontWeight: 600,
                  fontFamily: 'inherit',
                  color: 'var(--parch)',
                  background: 'var(--ink)',
                  border: 'none',
                  borderRadius: '9999px',
                  cursor: 'pointer',
                }}
              >
                {ocupado ? 'Enviando…' : 'Enviarme mi acceso'}
              </button>

              {error && (
                <p style={{ margin: '16px 0 0', fontSize: '13px', color: 'var(--terra)', textAlign: 'center' }}>
                  {error}
                </p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{
          background: 'var(--parch)',
          padding: '20px 40px',
          textAlign: 'center',
          borderTop: '1px solid rgba(128,128,128,0.15)',
        }}>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--ink)', opacity: 0.35 }}>
            Hecho con <span style={{ color: 'var(--terra)' }}>&#9829;</span> desde Malinalco, México
          </p>
        </div>
      </div>
    </div>
  )
}
