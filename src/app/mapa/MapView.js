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

export default function MapView({ items, categorias, lugares = [], grupos = [] }) {
  const [capa, setCapa] = useState('todo') // todo | lugares | negocios
  const [grupo, setGrupo] = useState('todos')
  const [ubicando, setUbicando] = useState(false)
  const [avisoUbic, setAvisoUbic] = useState('')
  const yoRef = useRef(null)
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

  // Número fijo por lugar (coincide con la lista de la página aunque filtres).
  const lugaresVis = useMemo(() => lugares
    .map((l, i) => ({ ...l, n: i + 1 }))
    .filter((l) => grupo === 'todos' || l.grupo === grupo), [lugares, grupo])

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
    const map = L.map(elRef.current, { scrollWheelZoom: false, zoomControl: false }).setView(CENTRO, 15)
    L.control.zoom({ position: 'bottomright' }).addTo(map)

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
      lugaresVis.forEach((l) => {
        const m = L.marker([l.lat, l.lng], { icon: lugarIcon(l.n), zIndexOffset: -100, title: l.nombre })
          .bindPopup(popupLugar(l, l.n), { className: 'mp-popup' })
          .bindTooltip(esc(l.nombre), { direction: 'top', offset: [0, -16], className: 'mp-label' })
        m.addTo(lugLayer)
        lugarMarkers.current[l.id] = m
        // Los lugares lejanos no estiran el encuadre inicial (se ven al alejar).
        if (!l.lejos || grupo !== 'todos') pts.push([l.lat, l.lng])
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
  }, [filtered, lugaresVis, grupo, verLugares, verNegocios])

  // Enlaces "Ver en el mapa" de la lista (#lugar-<id>): vuela al lugar y abre su ficha.
  useEffect(() => {
    function irAlLugar() {
      const m = /^#lugar-(.+)$/.exec(window.location.hash || '')
      if (!m) return
      const id = decodeURIComponent(m[1])
      const l = lugares.find((x) => x.id === id)
      if (!l || !mapRef.current) return
      if (capa === 'negocios') { setCapa('todo'); return }
      if (grupo !== 'todos' && grupo !== l.grupo) { setGrupo('todos'); return }
      wrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      mapRef.current.flyTo([l.lat, l.lng], 17, { duration: 0.9 })
      setTimeout(() => lugarMarkers.current[id]?.openPopup(), 950)
    }
    const t = setTimeout(irAlLugar, 300)
    window.addEventListener('hashchange', irAlLugar)
    return () => { clearTimeout(t); window.removeEventListener('hashchange', irAlLugar) }
  }, [lugares, capa, grupo])

  // "¿Dónde estoy?": punto azul con tu ubicación (no se guarda ni se envía).
  function ubicarme() {
    const map = mapRef.current
    if (!map || !navigator.geolocation) { setAvisoUbic('Tu navegador no comparte ubicación.'); return }
    setUbicando(true); setAvisoUbic('')
    navigator.geolocation.getCurrentPosition((pos) => {
      setUbicando(false)
      const ll = [pos.coords.latitude, pos.coords.longitude]
      if (yoRef.current) yoRef.current.remove()
      yoRef.current = L.marker(ll, {
        icon: L.divIcon({ className: 'mp-yo', html: '<span class="mp-yo-p"></span><span class="mp-yo-d"></span>', iconSize: [18, 18], iconAnchor: [9, 9] }),
        zIndexOffset: 1000, interactive: false,
      }).addTo(map)
      const lejos = map.distance(ll, CENTRO) > 15000
      if (lejos) { setAvisoUbic('Estás lejos de Malinalco: te marcamos, pero el mapa se queda en el pueblo.'); return }
      map.flyTo(ll, 16, { duration: 0.9 })
    }, () => { setUbicando(false); setAvisoUbic('No pudimos obtener tu ubicación.') }, { enableHighAccuracy: true, timeout: 10000 })
  }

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
    ['lugares', `Lugares del pueblo · ${lugares.length}`],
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
        /* Mapa con tono cálido de cantera (mismos datos de OSM, otra piel). */
        .mp-map .leaflet-tile-pane { filter: sepia(.32) saturate(.88) hue-rotate(-6deg) contrast(.96) brightness(1.03); }
        .mp-map { background: #E9E0CC !important; }
        .mp-map .leaflet-control-zoom { border: none !important; box-shadow: 0 6px 18px rgba(0,0,0,.25) !important; border-radius: 12px; overflow: hidden; }
        .mp-map .leaflet-control-zoom a { background: rgba(28,59,40,.94) !important; color: #E7C86A !important; border-color: rgba(220,178,74,.25) !important; width: 34px; height: 34px; line-height: 34px; }
        .mp-map .leaflet-control-attribution { background: rgba(246,240,224,.75) !important; font-size: 10px; }
        .mp-label {
          background: rgba(28,59,40,.92) !important; color: #F6F0E0 !important; border: 1px solid rgba(220,178,74,.45) !important;
          border-radius: 999px !important; padding: 3px 9px !important; font: 700 11.5px 'Plus Jakarta Sans', system-ui, sans-serif !important;
          box-shadow: 0 3px 10px rgba(0,0,0,.25) !important; pointer-events: none;
        }
        .mp-label::before { display: none !important; }
        .mp-vignette { position: absolute; inset: 0; border-radius: 18px; pointer-events: none; z-index: 640;
          box-shadow: inset 0 0 0 1px rgba(220,178,74,.35), inset 0 0 0 7px rgba(28,59,40,.0), inset 0 0 70px rgba(28,59,40,.35); }
        .mp-frame { position: absolute; inset: 9px; border-radius: 12px; pointer-events: none; z-index: 641; border: 1px solid rgba(220,178,74,.4); }
        .mp-cartucho { position: absolute; left: 14px; bottom: 14px; z-index: 650; pointer-events: none;
          display: flex; align-items: center; gap: 10px; padding: 9px 14px 9px 10px; border-radius: 14px;
          background: rgba(28,59,40,.92); border: 1px solid rgba(220,178,74,.5); box-shadow: 0 8px 22px rgba(0,0,0,.3); backdrop-filter: blur(6px); }
        .mp-cartucho b { display: block; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 19px; font-weight: 600; color: #F6F0E0; line-height: 1; }
        .mp-cartucho small { display: block; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: #DCB24A; margin-top: 3px; font-weight: 800; }
        .mp-yo-btn { position: absolute; top: 12px; left: 12px; z-index: 650; display: inline-flex; align-items: center; gap: 7px;
          background: rgba(246,240,224,.96); color: #1C3B28; border: 1px solid rgba(220,178,74,.6); border-radius: 999px;
          padding: 8px 13px; font-size: 12.5px; font-weight: 800; cursor: pointer; box-shadow: 0 6px 18px rgba(0,0,0,.25); }
        .mp-yo-btn:hover { background: #fff; }
        .mp-yo { overflow: visible; }
        .mp-yo-d { position: absolute; top: 50%; left: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
          background: #2F7DE1; border: 3px solid #fff; box-shadow: 0 1px 5px rgba(0,0,0,.4); z-index: 2; }
        .mp-yo-p { position: absolute; top: 50%; left: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
          background: #2F7DE1; animation: mpPulse 2s ease-out infinite; z-index: 1; }
        .mp-g { border: 1px solid rgba(220,178,74,.22); background: transparent; color: rgba(246,240,224,.7); border-radius: 999px;
          padding: 6px 12px; font-size: 12.5px; font-weight: 700; cursor: pointer; transition: all .15s ease; }
        .mp-g:hover { color: #F6F0E0; border-color: rgba(220,178,74,.5); }
        .mp-g[aria-pressed="true"] { color: #E7C86A; border-color: #DCB24A; background: rgba(220,178,74,.1); }
        .mp-stats { display: flex; gap: 18px; flex-wrap: wrap; margin: 0 0 14px; font-size: 12.5px; color: rgba(242,237,227,.65); }
        .mp-stats b { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 22px; font-weight: 600; color: #E7C86A; margin-right: 5px; font-variant-numeric: lining-nums; }
        @media (max-width: 560px) {
          .mp-cartucho { display: none; }
          .mp-row { flex-wrap: nowrap !important; overflow-x: auto; scrollbar-width: none; margin-right: -24px; padding-right: 24px; }
          .mp-row::-webkit-scrollbar { display: none; }
          .mp-row button { flex: 0 0 auto; }
        }
        @media (prefers-reduced-motion: reduce) { .mp-pulse, .mp-yo-p { animation: none; opacity: 0; } }
      `}</style>

      <div className="mp-stats" aria-hidden="true">
        <span><b>{lugares.length}</b>lugares del pueblo</span>
        <span><b>{items.length}</b>{items.length === 1 ? 'negocio verificado' : 'negocios verificados'}</span>
        {items.some((b) => b.estado?.open) && (
          <span><b>{items.filter((b) => b.estado?.open).length}</b>abiertos ahora</span>
        )}
      </div>
      <div className="mp-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }} role="group" aria-label="Qué mostrar en el mapa">
        {CAPAS.map(([k, label]) => (
          <button key={k} type="button" className="mp-chip" aria-pressed={capa === k} onClick={() => setCapa(k)}>
            {label}
          </button>
        ))}
      </div>

      {verLugares && grupos.length > 0 && (
        <div className="mp-row" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }} role="group" aria-label="Tipo de lugar">
          {[{ id: 'todos', nombre: 'Todos los lugares' }, ...grupos].map((g) => (
            <button key={g.id} type="button" className="mp-g" aria-pressed={grupo === g.id} onClick={() => setGrupo(g.id)}>
              {g.nombre}
            </button>
          ))}
        </div>
      )}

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
        <div ref={elRef} className="mp-map" style={{
          height: 'min(68vh, 620px)', width: '100%', borderRadius: 18, overflow: 'hidden',
          border: '1px solid rgba(220,178,74,.3)', background: '#1C3B28',
          boxShadow: '0 24px 60px rgba(0,0,0,.25)',
        }} />
        <div className="mp-vignette" />
        <div className="mp-frame" />
        <button type="button" className="mp-yo-btn" onClick={ubicarme} disabled={ubicando}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/></svg>
          {ubicando ? 'Buscándote…' : '¿Dónde estoy?'}
        </button>
        <div className="mp-cartucho" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="#DCB24A" strokeWidth="1.2"/><path d="M20 4 L24 20 L20 36 L16 20 Z" fill="#DCB24A"/><path d="M20 4 L24 20 L16 20 Z" fill="#F6E3A6"/></svg>
          <span><b>Malinalco</b><small>Pueblo Mágico · Edo. de México</small></span>
        </div>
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
