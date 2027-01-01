'use client'
import { useCallback, useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { agrupar, etiquetasQueCaben, iconoDe } from '@/lib/mapaPuntos'
import { svgIcono } from './Icono'

// Jardín principal: el centro de la primera vista.
const CENTRO = [18.9513, -99.4976]
const PICO = 292 // alto visible de la hoja en celular (igual que --pico en brujula.css)

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const esCelular = (map) => map.getSize().x < 768
// Lo que tapan el buscador (arriba) y la hoja (abajo) en celular.
const margen = (map) => (esCelular(map) ? { arriba: 124, abajo: PICO } : { arriba: 0, abajo: 0 })

// Centro del mapa para que `ll` quede en medio de la parte visible.
function centroVisible(map, ll, z) {
  const { arriba, abajo } = margen(map)
  return map.unproject(map.project(ll, z).add([0, (abajo - arriba) / 2]), z)
}

function icono(grupo, sel, conNombre) {
  const activo = grupo.items.find((p) => p.id === sel)
  const p = activo || grupo.items.find((x) => x.negocio) || grupo.items[0]
  const n = grupo.items.length
  return L.divIcon({
    className: `bj-pin${p.negocio ? ' neg' : ''}${activo ? ' sel' : ''}`,
    html: `<span class="bj-med">${svgIcono(iconoDe(p), activo ? 22 : 17)}${n > 1 ? `<b>${n}</b>` : ''}</span>${activo || conNombre ? `<span class="bj-eti">${esc(p.corto)}</span>` : ''}`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  })
}

export default function MapView({ puntos, encuadre, sel, yo, onPunto, onGrupo, onFondo }) {
  const elRef = useRef(null)
  const mapRef = useRef(null)
  const capaRef = useRef(null)
  const datos = useRef({})
  useEffect(() => { datos.current = { puntos, sel, onPunto, onGrupo, onFondo } })

  const dibujar = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    const { puntos, sel } = datos.current
    const z = map.getZoom()
    // El elegido va primero: así nunca queda escondido dentro de otro punto.
    const orden = [...puntos].sort((a, b) => (b.id === sel) - (a.id === sel))
    const grupos = agrupar(orden.map((p) => ({ ...p, ...(({ x, y }) => ({ x, y }))(map.project([p.lat, p.lng], z)) })))
    const conNombre = etiquetasQueCaben(grupos)
    capaRef.current.clearLayers()
    grupos.forEach((g, i) => {
      const a = g.items[0]
      const nombre = g.items.length > 1 ? `${g.items.length} en este punto: ${g.items.map((p) => p.corto).join(', ')}` : a.corto
      const m = L.marker([a.lat, a.lng], {
        icon: icono(g, sel, conNombre.has(i)), title: nombre, alt: nombre,
        zIndexOffset: a.id === sel ? 1000 : g.items.some((p) => p.negocio) ? 300 : 0,
      })
      m.on('click', () => {
        map.scrollWheelZoom.enable()
        if (g.items.length > 1) datos.current.onGrupo(g.items.map((p) => p.id))
        else datos.current.onPunto(a.id)
      })
      m.addTo(capaRef.current)
      // Cada punto palpita a su tiempo: juntos se verían como una alarma.
      m.getElement()?.style.setProperty('--d', `${((i * 0.83) % 3.6).toFixed(2)}s`)
    })
  }, [])

  useEffect(() => {
    if (mapRef.current || !elRef.current) return
    const map = L.map(elRef.current, { scrollWheelZoom: false, zoomControl: false })
    mapRef.current = map
    const z = esCelular(map) ? 15 : 16
    map.setView(centroVisible(map, CENTRO, z), z, { animate: false })
    L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(map)
    map.attributionControl.setPrefix(false)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
    }).addTo(map)
    capaRef.current = L.layerGroup().addTo(map)
    // Zoom con la rueda solo después de un clic (no secuestra el scroll de la página).
    map.on('click', () => { map.scrollWheelZoom.enable(); datos.current.onFondo() })
    map.on('mouseout', () => map.scrollWheelZoom.disable())
    map.on('zoomend', dibujar)
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(elRef.current)
    return () => { ro.disconnect(); map.remove(); mapRef.current = null }
  }, [dibujar])

  useEffect(dibujar, [puntos, sel, dibujar])

  // Encuadra al cambiar de filtro o búsqueda; la primera vista es el centro del pueblo.
  const previo = useRef(encuadre)
  useEffect(() => {
    const map = mapRef.current
    if (!map || previo.current === encuadre) return
    previo.current = encuadre
    const { puntos } = datos.current
    if (encuadre === 'todo') {
      const z = esCelular(map) ? 15 : 16
      map.setView(centroVisible(map, CENTRO, z), z)
    } else if (puntos.length) {
      const { arriba, abajo } = margen(map)
      map.fitBounds(puntos.map((p) => [p.lat, p.lng]), { paddingTopLeft: [50, arriba + 40], paddingBottomRight: [50, abajo + 50], maxZoom: 17 })
    }
  }, [encuadre])

  useEffect(() => {
    const map = mapRef.current
    const p = sel && datos.current.puntos.find((x) => x.id === sel)
    if (!map || !p) return
    const z = Math.max(map.getZoom(), 16)
    const c = centroVisible(map, [p.lat, p.lng], z)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) map.setView(c, z, { animate: false })
    else map.flyTo(c, z, { duration: 0.7 })
  }, [sel])

  // Tu ubicación: punto azul, solo en este navegador.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !yo) return
    const ll = [yo.lat, yo.lng]
    const m = L.marker(ll, {
      icon: L.divIcon({ className: 'bj-yo', html: '<i></i>', iconSize: [20, 20], iconAnchor: [10, 10] }),
      zIndexOffset: 2000, interactive: false, keyboard: false,
    }).addTo(map)
    if (yo.cerca) map.setView(centroVisible(map, ll, 16), 16)
    return () => m.remove()
  }, [yo])

  return <div ref={elRef} className="bj-lienzo" role="region" aria-label="Mapa de Malinalco" />
}
