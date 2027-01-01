'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import TrackedLink from '@/app/components/TrackedLink'
import { FILTROS, filtrosDe, buscarPuntos, metros, fmtMetros, iconoDe } from '@/lib/mapaPuntos'
import { miniatura } from '@/lib/miniatura'
import Icono from './Icono'
import './brujula.css'

// Leaflet usa window: el mapa carga solo en el cliente. La lista sí viene en el HTML.
const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => <div className="bj-lienzo bj-carga">Cargando mapa…</div>,
})

const fotoDe = (p, grande) => {
  if (p.negocio) return miniatura(p.photo, grande ? 828 : 256)
  return p.foto ? `/img/mapa/${p.id}${grande ? '' : '-m'}.webp` : null
}

function Foto({ p, grande }) {
  const src = fotoDe(p, grande)
  return (
    <span className="bj-foto">
      <Icono n={iconoDe(p)} s={26} w={1.5} />
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async"
          onError={(e) => {
            // Si el optimizador falla, la foto original; si tampoco, queda el ícono.
            const el = e.currentTarget
            if (p.photo && el.src !== p.photo) el.src = p.photo
            else el.style.display = 'none'
          }} />
      )}
    </span>
  )
}

function Estado({ p }) {
  if (!p.negocio || !p.estado?.label) return null
  const c = p.estado.recepcion && !p.estado.open ? 'neutro' : p.estado.open ? 'si' : p.estado.opensSoon ? 'pronto' : 'no'
  return <span className={`bj-est ${c}`}>{p.estado.label}</span>
}

// Insignia pública del negocio (nunca el nombre del plan).
const Insignia = ({ p }) => (p.insignia ? <em className="bj-ins">{p.insignia}</em> : null)

export default function Brujula({ puntos }) {
  const [filtro, setFiltro] = useState('todo')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const [grupo, setGrupo] = useState(null) // ids de un punto con varios
  const [yo, setYo] = useState(null)
  const [ubicando, setUbicando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [listaAbierta, setListaAbierta] = useState(false)
  const raiz = useRef(null)
  const panel = useRef(null)
  const volverA = useRef(0)

  const conteo = useMemo(() => {
    const m = {}
    for (const p of puntos) for (const f of filtrosDe(p)) m[f] = (m[f] || 0) + 1
    return m
  }, [puntos])

  const { visibles, sinExacto } = useMemo(() => {
    const base = puntos.filter((p) => filtrosDe(p).includes(filtro))
    const r = buscarPuntos(base, q)
    return { visibles: r.lista, sinExacto: r.sinExacto }
  }, [puntos, filtro, q])

  const jardin = puntos.find((p) => p.id === 'jardin')
  const desde = yo?.cerca ? yo : jardin
  const aCuanto = (p) => {
    if (!desde || p.id === desde.id) return null
    return `a ${fmtMetros(metros(p, desde))} ${yo?.cerca ? 'de ti' : 'del jardín'}`
  }

  const lista = useMemo(() => {
    const base = grupo ? visibles.filter((p) => grupo.includes(p.id)) : visibles
    return yo?.cerca && !q ? [...base].sort((a, b) => metros(a, yo) - metros(b, yo)) : base
  }, [visibles, grupo, yo, q])

  const elegido = sel ? puntos.find((p) => p.id === sel) : null

  const arriba = useCallback((suave = true) => {
    panel.current?.scrollTo({ top: 0 })
    const y = raiz.current ? raiz.current.getBoundingClientRect().top + window.scrollY : 0
    // En celular la hoja baja y deja ver el mapa; en compu no se mueve la página si ya se ve.
    if (window.scrollY > y || raiz.current?.getBoundingClientRect().top > 120) window.scrollTo({ top: y, behavior: suave ? 'smooth' : 'auto' })
  }, [])

  const elegir = useCallback((id) => {
    volverA.current = panel.current?.scrollTop || 0
    setSel(id)
    arriba()
  }, [arriba])

  const abrirGrupo = useCallback((ids) => { setSel(null); setGrupo(ids); arriba() }, [arriba])
  const soltar = useCallback(() => { setSel(null); setGrupo(null) }, [])
  const regresar = () => {
    setSel(null)
    requestAnimationFrame(() => panel.current?.scrollTo({ top: volverA.current }))
  }
  const cambiarFiltro = (f) => { setFiltro(f); setSel(null); setGrupo(null); panel.current?.scrollTo({ top: 0 }) }

  // Enlaces "Ver en el mapa" de la página (#lugar-<id>).
  useEffect(() => {
    function ir() {
      const m = /^#lugar-(.+)$/.exec(window.location.hash || '')
      const id = m && decodeURIComponent(m[1])
      if (!id || !puntos.some((p) => p.id === id)) return
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      setFiltro('todo'); setQ(''); setGrupo(null)
      elegir(id)
    }
    const t = setTimeout(ir, 300)
    window.addEventListener('hashchange', ir)
    return () => { clearTimeout(t); window.removeEventListener('hashchange', ir) }
  }, [puntos, elegir])

  // En celular: al subir la lista sobre el mapa aparece el botón "Ver mapa".
  useEffect(() => {
    const ver = () => setListaAbierta((panel.current?.getBoundingClientRect().top ?? 999) < 220)
    ver()
    window.addEventListener('scroll', ver, { passive: true })
    return () => window.removeEventListener('scroll', ver)
  }, [])

  function ubicarme() {
    if (!navigator.geolocation) { setAviso('Tu navegador no comparte ubicación.'); return }
    setUbicando(true); setAviso('')
    navigator.geolocation.getCurrentPosition((pos) => {
      setUbicando(false)
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      const cerca = !jardin || metros(p, jardin) < 15000
      setSel(null); setGrupo(null)
      setYo({ ...p, cerca })
      if (!cerca) setAviso('Aún estás lejos de Malinalco: las distancias son desde el jardín.')
    }, () => { setUbicando(false); setAviso('No pudimos obtener tu ubicación.') }, { enableHighAccuracy: true, timeout: 10000 })
  }

  const titulo = grupo
    ? `${lista.length} en este punto`
    : `${visibles.length} ${filtro === 'todo' && !q ? 'lugares y negocios' : visibles.length === 1 ? 'resultado' : 'resultados'}`

  return (
    <section className="bj" ref={raiz} id="mapa">
      <div className="bj-busca">
        <h1><small>Mapa de Malinalco</small>¿Qué buscas en el pueblo?</h1>
        <form className="bj-campo" role="search" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur() }}>
          <Icono n="buscar" s={19} w={2.2} />
          <input type="search" value={q} enterKeyHint="search" autoComplete="off"
            onChange={(e) => { setQ(e.target.value); setSel(null); setGrupo(null) }}
            placeholder="Convento, hospedaje, doctor…" aria-label="Buscar en el mapa" />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Borrar búsqueda"><Icono n="cerrar" s={17} w={2.2} /></button>}
        </form>
        <div className="bj-filtros" role="group" aria-label="Filtrar el mapa">
          {FILTROS.filter((f) => conteo[f.id]).map((f) => (
            <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => cambiarFiltro(f.id)}>
              <Icono n={f.id} s={15} w={2} />{f.nombre}<small>{conteo[f.id]}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="bj-mapa">
        <MapView puntos={visibles} encuadre={`${filtro}${q.trim() && !sinExacto ? `:${q.trim()}` : ''}`}
          sel={sel} yo={yo} onPunto={elegir} onGrupo={abrirGrupo} onFondo={soltar} />
        <button type="button" className="bj-ubica" onClick={ubicarme} disabled={ubicando} aria-label="¿Dónde estoy?" title="¿Dónde estoy?">
          <Icono n="yo" s={20} w={2} />
        </button>
        <p className="bj-aviso" role="status">{ubicando ? 'Buscándote…' : aviso}</p>
        <Link href="/#negocios" className="bj-cta">¿Tu negocio en este mapa? <b>Aparece aquí →</b></Link>
      </div>

      <div className="bj-panel" ref={panel}>
        <span className="bj-asa" aria-hidden="true" />
        {elegido ? (
          <article className="bj-ficha" key={elegido.id}>
            <button type="button" className="bj-volver" onClick={regresar}><Icono n="atras" s={16} w={2.3} />Volver a la lista</button>
            <div className="bj-ficha-cab">
              <Foto p={elegido} grande />
              <div>
                <p className="bj-tipo">{elegido.tipo}{elegido.precio && ` · desde ${elegido.precio}`}<Insignia p={elegido} /></p>
                <h2>{elegido.nombre}</h2>
                <p className="bj-meta"><Estado p={elegido} />{aCuanto(elegido) && <span>{aCuanto(elegido)}</span>}</p>
              </div>
            </div>
            <div className="bj-acc">
              {elegido.negocio && <Link className="bj-oro" href={`/negocio/${elegido.slug}?ref=mapa`}>Ver ficha</Link>}
              {elegido.historia && <Link className="bj-oro" href={`/historias/${elegido.historia}?ref=mapa`}>Leer la historia</Link>}
              <TrackedLink className="bj-linea" target="_blank" rel="noopener noreferrer"
                {...(elegido.negocio ? { bid: elegido.id, kind: 'maps', origen: 'mapa' } : { event: 'mapa_como_llegar', eventParams: { lugar: elegido.id } })}
                href={`https://www.google.com/maps/dir/?api=1&destination=${elegido.lat},${elegido.lng}`}>
                <Icono n="ruta" s={15} w={2} />Cómo llegar
              </TrackedLink>
            </div>
            {elegido.desc && <p className="bj-desc">{elegido.desc}</p>}
          </article>
        ) : (
          <>
            <div className="bj-cab">
              <span aria-live="polite">{titulo}</span>
              {grupo
                ? <button type="button" onClick={soltar}>Ver todo</button>
                : <button type="button" className="bj-solo-cel" onClick={() => panel.current && window.scrollTo({ top: panel.current.getBoundingClientRect().top + window.scrollY - 8, behavior: 'smooth' })}>
                    <Icono n="lista" s={16} w={2} />Ver lista
                  </button>}
            </div>
            {sinExacto && <p className="bj-nota">No encontramos “{q.trim()}” en el mapa. Esto es lo que sí hay:</p>}
            <ul className="bj-lista">
              {lista.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => elegir(p.id)}>
                    <Foto p={p} />
                    <span className="bj-txt">
                      <span className="bj-tipo">{p.tipo}{p.precio && ` · desde ${p.precio}`}<Insignia p={p} /></span>
                      <strong>{p.corto}</strong>
                      <span className="bj-meta">{p.breve && <span>{p.breve}</span>}<Estado p={p} />{aCuanto(p) && <span className="bj-lejos">{aCuanto(p)}</span>}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="bj-pie">Distancias en línea recta. <Link href="/directorio">Ver el directorio completo</Link></p>
          </>
        )}
        {listaAbierta && (
          <button type="button" className="bj-vermapa" onClick={() => arriba()}><Icono n="mapa" s={17} w={2} />Ver mapa</button>
        )}
      </div>
    </section>
  )
}
