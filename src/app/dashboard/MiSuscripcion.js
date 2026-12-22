'use client'
import { useState } from 'react'
import { PLANS, DIAS_GRACIA, fmtPrecio } from '@/lib/plans'

const fecha = (unix) => new Date(unix * 1000).toLocaleDateString('es-MX', {
  timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', year: 'numeric',
})

// Qué se cobra, cuándo, y cómo cancelar. La baja y la tarjeta se manejan en el
// portal seguro de Stripe (/api/stripe/suscripcion).
export default function MiSuscripcion({ businessId, sub }) {
  const [abriendo, setAbriendo] = useState(null)
  const [error, setError] = useState(null)

  async function abrir(accion) {
    if (abriendo) return
    setAbriendo(accion)
    setError(null)
    try {
      const res = await fetch('/api/stripe/suscripcion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId, accion }),
      })
      const data = await res.json()
      if (data.url) { window.location.assign(data.url); return }
      setError(data.error || 'No pudimos abrir tu suscripción. Intenta de nuevo.')
    } catch {
      setError('Error de conexión. Intenta de nuevo.')
    }
    setAbriendo(null)
  }

  const nombre = PLANS[sub.tier]?.name || 'Tu plan'
  const boton = (accion, texto, principal) => (
    <button type="button" onClick={() => abrir(accion)} disabled={!!abriendo} style={{
      flex: '1 1 200px', minHeight: '46px', padding: '10px 18px', borderRadius: '9999px', cursor: 'pointer',
      fontFamily: 'inherit', fontSize: '14px', fontWeight: 600,
      background: principal ? 'var(--ink)' : 'transparent', color: principal ? 'var(--parch)' : 'var(--ink)',
      border: '1.5px solid var(--ink)', opacity: abriendo === accion ? 0.6 : 1,
    }}>{abriendo === accion ? 'Abriendo…' : texto}</button>
  )

  return (
    <div id="mi-suscripcion" style={{
      margin: '0 0 24px', padding: '18px 20px', borderRadius: '14px',
      background: 'var(--parch)', border: '1px solid rgba(128,128,128,0.22)', color: 'var(--ink)',
    }}>
      <p style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{nombre} · pago {sub.periodo}</p>
      {sub.terminaEl ? (
        <p style={{ margin: '6px 0 16px', fontSize: '14px', lineHeight: 1.55 }}>
          Cancelaste tu plan y ya no se te cobra. Tu ficha sigue visible hasta el <strong>{fecha(sub.terminaEl)}</strong>, y {DIAS_GRACIA} días más por si cambias de opinión.
        </p>
      ) : sub.pagoPendiente ? (
        <p style={{ margin: '6px 0 16px', fontSize: '14px', lineHeight: 1.55 }}>
          <strong style={{ color: 'var(--terra)' }}>Tu último pago no pasó.</strong> Actualiza tu tarjeta para que tu ficha siga visible.
        </p>
      ) : (
        <p style={{ margin: '6px 0 16px', fontSize: '14px', lineHeight: 1.55 }}>
          Se renueva el <strong>{fecha(sub.periodoHasta)}</strong>{sub.monto ? <> por <strong>${fmtPrecio(sub.monto)} MXN</strong></> : null}.
        </p>
      )}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {sub.terminaEl
          ? boton('administrar', 'Reactivar mi plan', true)
          : <>{boton('administrar', sub.pagoPendiente ? 'Actualizar mi tarjeta' : 'Mi tarjeta y recibos', true)}{boton('cancelar', 'Cancelar mi plan')}</>}
      </div>
      {!sub.terminaEl && (
        <p style={{ margin: '12px 0 0', fontSize: '13px', lineHeight: 1.5, opacity: 0.75 }}>
          Cancelar es simple: tocas el botón, confirmas y listo. No se te vuelve a cobrar y tu ficha sigue visible hasta terminar lo que ya pagaste{sub.periodo === 'anual' ? ' (los meses restantes del año no se reembolsan)' : ''}.
        </p>
      )}
      {error && <p role="alert" style={{ margin: '12px 0 0', fontSize: '14px', color: 'var(--terra)' }}>{error}</p>}
    </div>
  )
}
