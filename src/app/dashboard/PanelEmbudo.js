'use client'
import { useEffect } from 'react'
import { registrarPaso, noMedir } from '@/lib/embudo'

// Marca "entró a su panel" y "pagó". El equipo y los clientes que ya pagan
// salen de la medición: el embudo es solo de negocios por registrarse.
export default function PanelEmbudo({ interno, activo, pagoExitoso }) {
  useEffect(() => {
    if (interno) {
      registrarPaso('interno')
      noMedir()
      return
    }
    if (pagoExitoso) registrarPaso('pagado')
    else if (!activo) registrarPaso('panel')
    if (activo) noMedir()
  }, [interno, activo, pagoExitoso])
  return null
}
