'use client'
import { useAbrirPortal, useSuscripcion } from './useSuscripcion'

// Cancelar a la vista, arriba y al final del panel. Solo aparece si hay
// suscripción en Stripe; si ya se canceló, ofrece reactivar.
export default function BotonCancelar({ businessId, isActive, style }) {
  const { sub } = useSuscripcion(businessId, isActive)
  const { abrir, abriendo, error } = useAbrirPortal(businessId)
  if (!sub) return null
  const [accion, texto] = sub.terminaEl ? ['administrar', 'Reactivar mi plan'] : ['cancelar', 'Cancelar mi plan']
  return (
    <div style={style}>
      <button type="button" onClick={() => abrir(accion)} disabled={!!abriendo} style={{
        minHeight: '44px', padding: '10px 20px', borderRadius: '9999px', cursor: 'pointer',
        fontFamily: 'inherit', fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap',
        background: 'transparent', color: '#F6F0E0', border: '1.5px solid rgba(246,240,224,0.6)',
        opacity: abriendo ? 0.6 : 1,
      }}>{abriendo ? 'Abriendo…' : texto}</button>
      {error && <p role="alert" style={{ margin: '8px 0 0', fontSize: '14px', color: '#F3B59B' }}>{error}</p>}
    </div>
  )
}
