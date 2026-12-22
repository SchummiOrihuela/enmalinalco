'use client'
import { useEffect, useState } from 'react'

// El botón de cancelar sale en tres lugares del panel: una sola consulta para todos.
const consultas = new Map()

function consultar(businessId) {
  if (!consultas.has(businessId)) {
    const consulta = fetch(`/api/stripe/suscripcion?businessId=${businessId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((d) => d.sub)
    consulta.catch(() => consultas.delete(businessId))
    consultas.set(businessId, consulta)
  }
  return consultas.get(businessId)
}

// sub: undefined = cargando, null = no tiene suscripción en Stripe.
export function useSuscripcion(businessId, isActive) {
  const [estado, setEstado] = useState({ sub: isActive ? undefined : null, errorSub: false })
  useEffect(() => {
    if (!isActive) return
    let vivo = true
    consultar(businessId)
      .then((sub) => { if (vivo) setEstado({ sub, errorSub: false }) })
      .catch(() => { if (vivo) setEstado({ sub: null, errorSub: true }) })
    return () => { vivo = false }
  }, [businessId, isActive])
  return estado
}

// Abre el portal de Stripe; accion "cancelar" va directo a la baja.
export function useAbrirPortal(businessId) {
  const [abriendo, setAbriendo] = useState(null)
  const [error, setError] = useState(null)

  // Al volver de Stripe con "atrás", el navegador puede mostrar la página congelada.
  useEffect(() => {
    const alVolver = (e) => { if (e.persisted) window.location.reload() }
    window.addEventListener('pageshow', alVolver)
    return () => window.removeEventListener('pageshow', alVolver)
  }, [])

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
  return { abrir, abriendo, error }
}
