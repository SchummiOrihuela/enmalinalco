'use client'
import { useEffect, useState } from 'react'
import { PLANS, FOUNDERS, precioFundador, fmtPrecio } from '@/lib/plans'
import OjoJaguar from '@/app/components/OjoJaguar'
import { registrarPaso } from '@/lib/embudo'

const ORDER = ['malinalli', 'cuauhtli', 'ocelotl']

const h2Style = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
  fontSize: '24px',
  fontWeight: 400,
  color: 'var(--ink)',
  margin: '0 0 6px',
}

function Check() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--verde)"
      strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0, marginTop: '2px' }}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

export default function PlansSection({ businessId, currentPlan, isActive }) {
  const [loading, setLoading] = useState(null)
  const [hovered, setHovered] = useState(null)

  // Un plan solo cuenta como "actual" si el negocio pagó (is_active).
  // Sin pago, el negocio no tiene plan activo aunque la columna `plan`
  // traiga el valor por defecto (malinalli).
  const activePlan = isActive ? currentPlan : null

  // Plan que eligió en la portada (antes del login): lo destacamos.
  const [elegido, setElegido] = useState(null)
  useEffect(() => {
    if (activePlan) return
    try {
      const k = localStorage.getItem('em_plan_elegido')
      if (k && PLANS[k]) setElegido(k) // eslint-disable-line react-hooks/set-state-in-effect
    } catch { /* modo privado */ }
  }, [activePlan])

  async function handleSubscribe(tier) {
    if (loading) return
    setLoading(tier)
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier, businessId }),
      })
      const data = await res.json()
      if (data.url) { registrarPaso('pago_inicio', tier); window.location.assign(data.url) }
      else { alert(data.error || 'Error al iniciar el checkout'); setLoading(null) }
    } catch (err) {
      alert('Error de conexión. Intenta de nuevo.'); setLoading(null)
    }
  }

  const currentName = activePlan ? PLANS[activePlan]?.name : null

  return (
    <div>
      {/* Pulso tenue para el plan activo (se detiene al pasar el cursor). */}
      <style>{`
        @keyframes planPulse {
          0%   { box-shadow: 0 0 0 0 rgba(220,178,74,0.55), 0 10px 30px rgba(220,178,74,0.10); }
          65%  { box-shadow: 0 0 0 16px rgba(220,178,74,0), 0 10px 30px rgba(220,178,74,0.10); }
          100% { box-shadow: 0 0 0 0 rgba(220,178,74,0), 0 10px 30px rgba(220,178,74,0.10); }
        }
        .plan-pulse { animation: planPulse 2s ease-out infinite; }
        @media (prefers-reduced-motion: reduce) { .plan-pulse { animation: none; } }
      `}</style>
      <h2 style={h2Style}>Tu suscripción</h2>
      <p style={{ fontSize: '15px', color: 'var(--ink)', opacity: 0.75, marginBottom: '22px' }}>
        {currentName
          ? <>Estás en el plan{' '}
              <strong style={{
                fontWeight: 800,
                fontSize: '18px',
                letterSpacing: '0.01em',
                color: 'var(--oro)',
              }}>{currentName}</strong>.</>
          : <><strong style={{
                fontWeight: 800,
                fontSize: '18px',
                letterSpacing: '0.01em',
                color: 'var(--oro)',
              }}>Sin plan activo</strong>. Tu ficha se publica en cuanto activas uno.</>}
      </p>
      {elegido && (
        <p style={{ fontSize: '14px', margin: '-10px 0 20px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(220,178,74,0.16)', color: 'var(--ink)' }}>
          En la portada elegiste <strong>{PLANS[elegido].name}</strong>. Lo marcamos abajo; puedes cambiarlo si otro te queda mejor.
        </p>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', alignItems: 'stretch' }}>
        {ORDER.map((tier) => {
          const p = PLANS[tier]
          const isActivo = activePlan === tier
          const isCurrent = isActivo || (!activePlan && elegido === tier)
          const isHover = hovered === tier
          return (
            <div key={tier}
              className={isCurrent && !isHover ? 'plan-pulse' : undefined}
              onMouseEnter={() => setHovered(tier)}
              onMouseLeave={() => setHovered(null)}
              style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              border: isCurrent ? '1.5px solid var(--oro)' : '1px solid rgba(128,128,128,0.22)',
              borderRadius: '18px',
              padding: '24px 22px',
              background: isCurrent
                ? 'linear-gradient(160deg, rgba(220,178,74,0.16), rgba(220,178,74,0.03))'
                : 'var(--parch)',
              transform: isHover ? 'translateY(-6px) scale(1.025)' : 'translateY(0) scale(1)',
              boxShadow: isHover
                ? '0 18px 44px rgba(0,0,0,0.22), 0 0 0 1px rgba(220,178,74,0.35)'
                : isCurrent
                  ? '0 0 0 4px rgba(220,178,74,0.10), 0 10px 30px rgba(220,178,74,0.10)'
                  : 'none',
              transition: 'transform .28s cubic-bezier(.2,.7,.3,1), box-shadow .28s ease',
              zIndex: isHover ? 2 : 1,
            }}>
              {/* Cinta de estado (solo el plan activo la lleva; así las 3 alinean) */}
              {isCurrent && (
                <span style={ribbon('var(--oro)', 'var(--ink)')}>{activePlan ? 'Tu plan actual' : 'Tu elección'}</span>
              )}

              {/* Nombre */}
              <div style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '34px',
                fontStyle: 'italic',
                fontWeight: 600,
                color: isCurrent ? 'var(--oro)' : 'var(--ink)',
                lineHeight: 1.05,
                letterSpacing: '-0.01em',
                marginTop: isCurrent ? '22px' : 0,
                paddingRight: '4px',
              }}>
                {p.name}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--ink)', opacity: 0.6, margin: '6px 0 16px' }}>
                {p.tagline}
              </div>

              {/* Precio */}
              <div style={{ marginBottom: '18px' }}>
                {FOUNDERS.active && !activePlan ? (
                  <>
                    <span style={{ fontSize: '15px', color: 'var(--ink)', opacity: 0.45, textDecoration: 'line-through', marginRight: 8 }}>${p.price}</span>
                    <span style={{ fontSize: '30px', fontWeight: 700, color: 'var(--ink)' }}>${fmtPrecio(precioFundador(tier))}</span>
                    <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--ink)', opacity: 0.5 }}> /mes MXN</span>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#9A7419', marginTop: 4 }}>
                      🌵 Fundadores −{FOUNDERS.descuento}% × {FOUNDERS.mesesDescuento} meses · luego ${p.price}
                    </div>
                  </>
                ) : (
                  <>
                    <span style={{ fontSize: '30px', fontWeight: 700, color: 'var(--ink)' }}>${p.price}</span>
                    <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--ink)', opacity: 0.5 }}> /mes MXN</span>
                  </>
                )}
              </div>

              {/* Beneficios */}
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
                {p.benefits.map((b, i) => {
                  const esOjo = b.includes('Ojo de Jaguar')
                  const ci = esOjo ? b.indexOf(':') : -1
                  const ojoLabel = ci >= 0 ? b.slice(0, ci) : b
                  const ojoDesc = ci >= 0 ? b.slice(ci + 1).trim() : ''
                  return (
                    <li key={i} style={{
                      display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13px', lineHeight: 1.45,
                      color: esOjo ? '#6E4A0E' : 'var(--ink)', opacity: esOjo ? 1 : 0.82,
                      fontWeight: esOjo ? 600 : 400,
                    }}>
                      {esOjo ? <OjoJaguar size={17} style={{ flexShrink: 0, marginTop: '1px' }} /> : <Check />}
                      {esOjo ? (
                        <span style={{ minWidth: 0 }}>
                          <strong style={{ fontWeight: 800, color: '#8A5E16' }}>{ojoLabel}</strong>
                          {ojoDesc && <span style={{ fontWeight: 400, color: 'var(--ink)', opacity: 0.85 }}>{' — ' + ojoDesc}</span>}
                        </span>
                      ) : b}
                    </li>
                  )
                })}
              </ul>

              {/* Botón (anclado abajo para alinear alturas) */}
              <button
                onClick={() => handleSubscribe(tier)}
                disabled={loading !== null || isActivo}
                style={{
                  marginTop: 'auto',
                  width: '100%',
                  padding: '12px',
                  borderRadius: '9999px',
                  border: isActivo ? '1.5px solid var(--oro)' : 'none',
                  background: isActivo ? 'transparent' : 'var(--ink)',
                  color: isActivo ? 'var(--oro)' : 'var(--parch)',
                  fontSize: '14px',
                  fontWeight: 600,
                  fontFamily: 'inherit',
                  cursor: isActivo ? 'default' : 'pointer',
                  opacity: loading === tier ? 0.6 : 1,
                }}
              >
                {isActivo ? '✓ Plan activo'
                  : loading === tier ? 'Cargando…'
                  : isCurrent ? `Activar ${p.name} →`
                  : 'Elegir este plan'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ribbon(bg, color) {
  return {
    position: 'absolute',
    top: '16px',
    right: '16px',
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.09em',
    color,
    background: bg,
    padding: '4px 10px',
    borderRadius: '9999px',
  }
}
