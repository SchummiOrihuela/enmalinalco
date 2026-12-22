'use client'

import { useEffect } from 'react'

// Cuenta la vista de una ficha SOLO cuando parece haber una persona: al primer
// gesto (tocar, mover el mouse, rueda, tecla) o tras 5 s con la página a la
// vista. Los robots que solo descargan el HTML, o que brincan de ficha en ficha
// en segundos, no llegan a contar. No se filtra por país: hay visitantes
// internacionales reales.
const ESPERA_MS = 5000
const GESTOS = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown']

export default function ContarVista({ bid, origen }) {
  useEffect(() => {
    if (navigator.webdriver) return // navegador automatizado
    let enviado = false
    let timer = null

    const limpiar = () => {
      clearTimeout(timer)
      GESTOS.forEach((g) => window.removeEventListener(g, contar))
      document.removeEventListener('visibilitychange', programar)
    }
    function contar() {
      if (enviado) return
      enviado = true
      limpiar()
      try {
        const payload = JSON.stringify({ id: bid, ref: origen || undefined })
        const ok = navigator.sendBeacon?.('/api/track-view', new Blob([payload], { type: 'application/json' }))
        if (!ok) {
          fetch('/api/track-view', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true,
          }).catch(() => {})
        }
      } catch { /* el conteo nunca rompe la página */ }
    }
    function programar() {
      clearTimeout(timer)
      if (document.visibilityState === 'visible') timer = setTimeout(contar, ESPERA_MS)
    }

    GESTOS.forEach((g) => window.addEventListener(g, contar, { passive: true }))
    document.addEventListener('visibilitychange', programar)
    programar()
    return limpiar
  }, [bid, origen])

  return null
}
