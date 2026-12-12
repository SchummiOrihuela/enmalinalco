'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import Link from 'next/link'

// Centro del pueblo de Malinalco.
const CENTRO = [18.9487, -99.4939]

const COLOR = { open: '#3A8C4E', soon: '#E0803A', closed: '#C0392B' }
const codeOf = (e) => (e?.open ? 'open' : (e?.opensSoon ? 'soon' : 'closed'))

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// Negocio: punto "semáforo" que late (sin gota/pin).
function pinIcon(code) {
  const c = COLOR[code]
  return L.divIcon({
    className: 'mp-pin',
    html: `
      <span class="mp-pulse" style="background:${c}"></span>
      <span class="mp-dot" style="background:${c}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -11],
  })
}

// Lugar del pueblo: medallón dorado numerado (mismo número que la lista).
function lugarIcon(n) {
  return L.divIcon({
    className: 'mp-lugar',
    html: `<span class="mp-med"><span>${n}</span></span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  })
}

function popupNegocio(b) {
  const code = codeOf(b.estado)
  const foto = b.photo
    ? `<img src="${esc(b.photo)}" alt="" style="width:100%;height:96px;object-fit:cover;border-radius:10px;margin-bottom:9px"/>`
    : ''
  const insignia = b.badge
    ? `<span style="display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7A5A12;background:linear-gradient(180deg,#F3DE9A,#DCB24A);padding:3px 8px;border-radius:999px;margin-bottom:6px">✦ ${esc(b.badge)}</span>`
    : ''
  const estado = b.estado?.label
    ? `<span style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:${COLOR[code]}">
         <span style="width:7px;height:7px;border-radius:50%;background:${COLOR[code]}"></span>${esc(b.estado.label)}
       </span>`
    : ''
  return `<div style="width:200px;font-family:'Plus Jakarta Sans',system-ui,sans-serif">
    ${foto}${insignia}
    <div style="font-weight:800;font-size:15px;color:#1C3B28;line-height:1.2">${esc(b.name)}</div>
    <div style="font-size:12px;color:#8A6D2F;margin:2px 0 6px">${esc(b.giro || b.category || '')}</div>
    ${estado}
    <a href="/negocio/${encodeURIComponent(b.slug)}?ref=mapa" style="display:block;margin-top:10px;text-align:center;background:#1C3B28;color:#F6F0E0;font-weight:700;font-size:13px;padding:9px;border-radius:9999px;text-decoration:none">Ver ficha →</a>
  </div>`
}

function popupLugar(l, n) {
  const link = l.historia
    ? `<a href="/historias/${l.historia}?ref=mapa" style="display:block;margin-top:11px;text-align:center;background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;font-weight:800;font-size:13px;padding:9px;border-radius:9999px;text-decoration:none">Leer la historia →</a>`
    : ''
  return `<div style="width:220px;font-family:'Plus Jakarta Sans',system-ui,sans-serif">
    <div style="font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#A8801F">${n} · ${esc(l.tipo)}</div>
    <div style="font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:20px;color:#1C3B28;line-height:1.1;margin:3px 0 6px">${esc(l.nombre)}</div>
    <div style="font-size:12.5px;line-height:1.5;color:#4A3F2C">${esc(l.desc)}</div>
    ${link}
  </div>`
}

export default function MapView({ items, categorias, lugares = [] }) {
  const [capa, setCapa] = useState('todo') // todo | lugares | negocios
  const [cat, setCat] = useState('all')
  const [estado, setEstado] = useState('todos')
  const mapRef = useRef(null)
  const lugaresLayerRef = useRef(null)
  const negociosLayerRef = useRef(null)
  const lugarMarkers = useRef({})
  const elRef = useRef(null)
  const wrapRef = useRef(null)

  const verLugares = capa !== 'negocios'
  const verNegocios = capa !== 'lugares'

  // Solo categorías con negocios ubicados.
  const cats = useMemo(() => {
    const present = new Set(items.map((b) => b.categorySlug))
    return categorias.filter((c) => present.has(c.slug))
  }, [items, categorias])

  const filtered = useMemo(() => items.filter((b) => {
    if (cat !== 'all' && b.categorySlug !== cat) return false
    if (estado === 'abierto' && !b.estado?.open) return false
    if (estado === 'pronto' && !b.estado?.opensSoon) return false
    if (estado === 'cerrado' && (b.estado?.open || b.estado?.opensSoon)) return false
    return true
  }), [items, cat, estado])

  // Inicializa el mapa una vez.
  useEffect(() => {
    if (mapRef.current || !elRef.current) return
    const map = L.map(elRef.current, { scrollWheelZoom: false }).setView(CENTRO, 15)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)
    // Zoom con la rueda solo después de un clic (no secuestra el scroll de la página).
    map.on('click', () => map.scrollWheelZoom.enable())
    map.on('mouseout', () => map.scrollWheelZoom.disable())
    lugaresLayerRef.current = L.layerGroup().addTo(map)
    negociosLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => { map.remove(); mapRef.current = null }
  }, [])

  // Redibuja marcadores al cambiar capa o filtros.
  useEffect(() => {
    const map = mapRef.current
    const lugLayer = lugaresLayerRef.current, negLayer = negociosLayerRef.current
    if (!map || !lugLayer || !negLayer) return
    lugLayer.clearLayers(); negLayer.clearLayers(); lugarMarkers.current = {}
    const pts = []
    if (verLugares) {
      lugares.forEach((l, i) => {
        const m = L.marker([l.lat, l.lng], { icon: lugarIcon(i + 1), zIndexOffset: -100, title: l.nombre })
          .bindPopup(popupLugar(l, i + 1), { className: 'mp-popup' })
        m.addTo(lugLayer)
        lugarMarkers.current[l.id] = m
        pts.push([l.lat, l.lng])
      })
    }
    if (verNegocios) {
      for (const b of filtered) {
        const lat = Number(b.lat), lng = Number(b.lng)
        if (!isFinite(lat) || !isFinite(lng)) continue
        L.marker([lat, lng], { icon: pinIcon(codeOf(b.estado)), zIndexOffset: 500, title: b.name })
          .bindPopup(popupNegocio(b), { className: 'mp-popup' })
          .addTo(negLayer)
        pts.push([lat, lng])
      }
    }
    if (pts.length) {
      try { map.fitBounds(pts, { padding: [46, 46], maxZoom: 16 }) } catch { /* noop */ }
    }
  }, [filtered, lugares, verLugares, verNegocios])

  // Enlaces "Ver en el mapa" de la lista (#lugar-<id>): vuela al lugar y abre su ficha.
  useEffect(() => {
    function irAlLugar() {
      const m = /^#lugar-(.+)$/.exec(window.location.hash || '')
      if (!m) return
      const id = decodeURIComponent(m[1])
      const l = lugares.find((x) => x.id === id)
      if (!l || !mapRef.current) return
      if (capa === 'negocios') { setCapa('todo'); return }
      wrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      mapRef.current.flyTo([l.lat, l.lng], 17, { duration: 0.9 })
      setTimeout(() => lugarMarkers.current[id]?.openPopup(), 950)
    }
    const t = setTimeout(irAlLugar, 300)
    window.addEventListener('hashchange', irAlLugar)
    return () => { clearTimeout(t); window.removeEventListener('hashchange', irAlLugar) }
  }, [lugares, capa])

  const selStyle = {
    appearance: 'none', WebkitAppearance: 'none',
    background: 'rgba(23,45,33,.9)', color: '#F6F0E0',
    border: '1px solid rgba(220,178,74,.35)', borderRadius: 10,
    padding: '10px 34px 10px 14px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
    backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23DCB24A\' stroke-width=\'3\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E")',
    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
  }

  const CAPAS = [
    ['todo', 'Todo el pueblo'],
    ['lugares', `Lugares · ${lugares.length}`],
    ['negocios', `Negocios · ${items.length}`],
  ]

  return (
    <div>
      <style>{`
        .mp-pin { overflow: visible; }
        .mp-dot {
          position: absolute; top: 50%; left: 50%;
          width: 16px; height: 16px; margin: -8px 0 0 -8px;
          border-radius: 50%; z-index: 2; pointer-events: auto;
          border: 2.5px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,.45);
        }
        .mp-pulse {
          position: absolute; top: 50%; left: 50%;
          width: 16px; height: 16px; margin: -8px 0 0 -8px;
          border-radius: 50%; z-index: 1; pointer-events: none;
          animation: mpPulse 2s ease-out infinite;
        }
        @keyframes mpPulse {
          0%   { transform: scale(0.7); opacity: 0.55; }
          100% { transform: scale(3); opacity: 0; }
        }
        .mp-lugar { overflow: visible; }
        .mp-med {
          display: flex; align-items: center; justify-content: center;
          width: 30px; height: 30px; border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #F6E3A6, #DCB24A 55%, #A8801F);
          border: 2.5px solid #1C3B28;
          box-shadow: 0 0 0 2px rgba(246,240,224,.9), 0 4px 12px rgba(0,0,0,.35);
          transition: transform .18s ease;
        }
        .mp-med span {
          font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 700;
          font-size: 16px; color: #1C3B28; line-height: 1; font-variant-numeric: lining-nums;
        }
        .mp-lugar:hover .mp-med { transform: scale(1.15); }
        .mp-popup .leaflet-popup-content-wrapper {
          border-radius: 16px; padding: 4px;
          box-shadow: 0 14px 40px rgba(0,0,0,.28);
          border: 1px solid rgba(220,178,74,.45);
        }
        .mp-popup .leaflet-popup-content { margin: 12px 14px; }
        .mp-chip {
          border: 1px solid rgba(220,178,74,.35); background: rgba(23,45,33,.6);
          color: rgba(246,240,224,.82); border-radius: 999px; padding: 8px 14px;
          font-size: 13.5px; font-weight: 700; cursor: pointer; transition: all .15s ease;
        }
        .mp-chip:hover { border-color: #DCB24A; color: #F6F0E0; }
        .mp-chip[aria-pressed="true"] {
          background: linear-gradient(180deg,#E7C86A,#DCB24A); color: #25201A; border-color: #DCB24A;
        }
        .mp-cta {
          position: absolute; top: 12px; right: 12px; z-index: 650;
          display: inline-flex; align-items: center; gap: 8px;
          background: rgba(28,59,40,.94); color: #F6F0E0; text-decoration: none;
          border: 1px solid rgba(220,178,74,.55); border-radius: 999px;
          padding: 8px 14px; font-size: 12.5px; font-weight: 700;
          box-shadow: 0 6px 18px rgba(0,0,0,.28); backdrop-filter: blur(6px);
        }
        .mp-cta b { color: #E7C86A; }
        .mp-cta:hover { border-color: #E7C86A; }
        @media (max-width: 560px) { .mp-cta { top: auto; bottom: 26px; right: 10px; font-size: 12px; } }
        @media (prefers-reduced-motion: reduce) { .mp-pulse { animation: none; opacity: 0; } }
      `}</style>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }} role="group" aria-label="Qué mostrar en el mapa">
        {CAPAS.map(([k, label]) => (
          <button key={k} type="button" className="mp-chip" aria-pressed={capa === k} onClick={() => setCapa(k)}>
            {label}
          </button>
        ))}
      </div>

      {verNegocios && items.length > 0 && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoría" style={selStyle}>
            <option value="all">Todas las categorías</option>
            {cats.map((c) => <option key={c.slug} value={c.slug}>{c.nombre}</option>)}
          </select>
          <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado" style={selStyle}>
            <option value="todos">Cualquier horario</option>
            <option value="abierto">🟢 Abierto ahora</option>
            <option value="pronto">🟠 Abre pronto</option>
            <option value="cerrado">🔴 Cerrado</option>
          </select>
        </div>
      )}

      <div ref={wrapRef} id="mapa" style={{ position: 'relative', scrollMarginTop: 90 }}>
        <div ref={elRef} style={{
          height: 'min(68vh, 620px)', width: '100%', borderRadius: 18, overflow: 'hidden',
          border: '1px solid rgba(220,178,74,.3)', background: '#1C3B28',
          boxShadow: '0 24px 60px rgba(0,0,0,.25)',
        }} />
        <Link href="/#negocios" className="mp-cta">
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#E7C86A', boxShadow: '0 0 0 3px rgba(231,200,106,.25)' }} />
          ¿Tu negocio en este mapa? <b>Aparece aquí →</b>
        </Link>
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', marginTop: 12, fontSize: 12.5, color: 'rgba(242,237,227,.7)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 13, height: 13, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #F6E3A6, #DCB24A 55%, #A8801F)', border: '1.5px solid #1C3B28' }} />
          Lugar del pueblo
        </span>
        {[['open', 'Negocio abierto'], ['soon', 'Abre pronto'], ['closed', 'Cerrado']].map(([k, label]) => (
          <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: COLOR[k], border: '1.5px solid #fff' }} />
            {label}
          </span>
        ))}
        {verNegocios && (
          <span style={{ marginLeft: 'auto', fontWeight: 600 }}>
            {filtered.length} {filtered.length === 1 ? 'negocio verificado' : 'negocios verificados'}
          </span>
        )}
      </div>
    </div>
  )
}
