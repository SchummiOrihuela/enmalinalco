'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

// Solo cuentas del dueño del proyecto (no pagan): publica una ficha ya revisada.
export default function PublicarFicha({ businessId, slug }) {
  const router = useRouter()
  const [estado, setEstado] = useState(null)

  async function publicar() {
    setEstado('Publicando…')
    try {
      const r = await fetch('/api/negocio/publicar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId }),
      })
      if (!r.ok) throw new Error((await r.json()).error)
      router.refresh()
    } catch {
      setEstado('No se pudo publicar. Intenta de nuevo.')
    }
  }

  return (
    <div role="status" style={{ marginBottom: '22px', padding: '16px 18px', borderRadius: '14px', background: 'var(--surf)', color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', fontSize: '14px', lineHeight: 1.5 }}>
      <span style={{ flex: '1 1 320px' }}>
        <strong>Esta ficha está oculta al público.</strong> Revísala y publícala cuando te guste. Sin cobro, en Ocēlōtl.
        {estado && <span style={{ display: 'block', color: 'var(--terra)' }}>{estado}</span>}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
      <a href={`/negocio/${slug}`} target="_blank" rel="noopener" style={{ color: 'var(--verde)', fontWeight: 700 }}>Ver ficha</a>
      <button type="button" onClick={publicar} disabled={estado === 'Publicando…'} style={{ minHeight: '44px', padding: '10px 22px', borderRadius: '9999px', border: 'none', background: 'var(--ink)', color: 'var(--parch)', fontWeight: 700, fontSize: '14px', fontFamily: 'inherit', cursor: 'pointer' }}>
        Publicar
      </button>
      </span>
    </div>
  )
}
