// Guía de arranque del panel: 5 pasos con progreso y el aviso de que la
// ficha NO es pública hasta activar un plan. Desaparece cuando todo está listo.
export function pasosArranque({ business, photos = [], hours = [] }) {
  const b = business || {}
  return [
    { key: 'datos', titulo: 'Nombre, categoría y descripción', ayuda: 'Lo primero que lee el turista.', href: '#sec-negocio',
      ok: !!(b.name && b.category && b.description) },
    { key: 'contacto', titulo: 'WhatsApp y ubicación', ayuda: 'Para que te escriban y sepan llegar.', href: '#sec-contacto',
      ok: !!(b.whatsapp && (b.maps_url || (b.lat != null && b.lng != null))) },
    { key: 'fotos', titulo: 'Fotos reales de tu negocio', ayuda: 'Mínimo 1; con 3 te eligen más.', href: '#sec-fotos',
      ok: photos.length > 0 },
    { key: 'horario', titulo: 'Tu horario', ayuda: 'Así sales en "Abierto ahora".', href: '#sec-horario',
      ok: hours.length > 0 },
    { key: 'plan', titulo: 'Activa tu plan', ayuda: 'Tu ficha sale al público en ese momento.', href: '#planes',
      ok: !!b.is_active },
  ]
}

export default function OnboardingChecklist({ business, photos, hours }) {
  const pasos = pasosArranque({ business, photos, hours })
  const hechos = pasos.filter((p) => p.ok).length
  if (business && hechos === pasos.length) return null
  const siguiente = pasos.find((p) => !p.ok)
  const visible = !!business?.is_active
  // Canceló y terminó lo pagado: su ficha sigue a la vista unos días más.
  const enGracia = !visible && !!business?.grace_until && new Date(business.grace_until) > new Date()

  return (
    <div style={{
      margin: '0 0 22px', padding: '20px', borderRadius: '16px',
      background: 'var(--surf)', color: 'var(--ink)', boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
    }}>
      {!visible && (
        <div role="status" style={{
          display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px 14px', marginBottom: '16px',
          borderRadius: '10px', background: 'rgba(191,80,40,0.10)', border: '1px solid rgba(191,80,40,0.35)', fontSize: '14px', lineHeight: 1.5,
        }}>
          <span aria-hidden="true">👁️</span>
          <span>
            <strong>{enGracia
              ? `Tu plan terminó, pero tu ficha sigue visible hasta el ${new Date(business.grace_until).toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'long' })}.`
              : 'Tu ficha todavía no es visible para los turistas.'}</strong>{' '}
            {enGracia
              ? <><a href="#planes" style={{ color: 'var(--terra)', fontWeight: 700 }}>Reactiva tu plan</a> antes de esa fecha y no se oculta.</>
              : business
              ? <>Completa los pasos y <a href="#planes" style={{ color: 'var(--terra)', fontWeight: 700 }}>activa tu plan</a>: en ese momento sales en el directorio, el buscador y el mapa.</>
              : <>Empieza aquí abajo con el nombre de tu negocio. Son 5 pasos y toman unos 10 minutos.</>}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
        <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '26px', fontWeight: 500, margin: 0 }}>
          Arranca tu ficha
        </h2>
        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--verde)' }}>{hechos} de {pasos.length} listos</span>
      </div>
      <div aria-hidden="true" style={{ height: '8px', borderRadius: '99px', background: 'var(--parch)', margin: '10px 0 16px', overflow: 'hidden' }}>
        <div style={{ width: `${(hechos / pasos.length) * 100}%`, height: '100%', background: 'linear-gradient(90deg,var(--verde),var(--oro))', borderRadius: '99px' }} />
      </div>

      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {pasos.map((p, i) => {
          const actual = siguiente && p.key === siguiente.key
          const bloqueado = !business && i > 0
          return (
            <li key={p.key}>
              <a href={bloqueado ? undefined : p.href} style={{
                display: 'flex', gap: '12px', alignItems: 'center', padding: '10px 12px', borderRadius: '10px',
                textDecoration: 'none', color: 'inherit',
                background: actual ? 'rgba(220,178,74,0.16)' : 'transparent',
                border: actual ? '1px solid rgba(185,138,22,0.45)' : '1px solid transparent',
                opacity: bloqueado ? 0.5 : 1,
              }}>
                <span aria-hidden="true" style={{
                  flex: 'none', width: '26px', height: '26px', borderRadius: '50%', display: 'grid', placeItems: 'center',
                  fontSize: '13px', fontWeight: 700,
                  background: p.ok ? 'var(--verde)' : 'transparent', color: p.ok ? '#fff' : 'var(--ink)',
                  border: p.ok ? 'none' : '2px solid rgba(37,32,26,0.25)',
                }}>{p.ok ? '✓' : i + 1}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, fontSize: '15px', textDecoration: p.ok ? 'line-through' : 'none', opacity: p.ok ? 0.6 : 1 }}>{p.titulo}</span>
                  {!p.ok && <span style={{ display: 'block', fontSize: '13px', opacity: 0.7 }}>{p.ayuda}</span>}
                </span>
                {actual && !bloqueado && <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--oro)' }}>Hacerlo →</span>}
                <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{p.ok ? '(completado)' : '(pendiente)'}</span>
              </a>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
