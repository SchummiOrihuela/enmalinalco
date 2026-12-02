'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { BrandTile } from '@/app/components/BrandIcon'
import OpenBadge from '@/app/components/OpenBadge'
import { buscarCategoria } from '@/lib/categorias'

// Quita acentos y pasa a minúsculas para una búsqueda tolerante.
const norm = (s) =>
  (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function DirectoryBrowser({ businesses, categorias, initialQuery = '' }) {
  const [q, setQ] = useState(initialQuery)
  const [cat, setCat] = useState('all')
  const [openOnly, setOpenOnly] = useState(false)

  // Conteo por categoría (para las fichas de filtro).
  const counts = useMemo(() => {
    const m = {}
    for (const b of businesses) m[b.categorySlug] = (m[b.categorySlug] || 0) + 1
    return m
  }, [businesses])

  // Búsqueda que SIEMPRE devuelve negocios:
  // 1) coincidencias por nombre/servicio/giro, 2) negocios de la categoría que
  // corresponde a lo escrito (sinónimos: "papelería" → Tiendas), 3) si nada
  // coincide, todo el directorio con un aviso. Nunca una pantalla vacía.
  const { results, catSugerida, sinExacto } = useMemo(() => {
    const raw = q.trim()
    const needle = norm(raw)
    const base = businesses.filter((b) => {
      if (cat !== 'all' && b.categorySlug !== cat) return false
      if (openOnly && !(b.estado && b.estado.open)) return false
      return true
    })
    if (!needle) return { results: base, catSugerida: null, sinExacto: false }
    const directos = base.filter((b) => norm(b.haystack).includes(needle))
    const catMatch = buscarCategoria(raw)
    const ids = new Set(directos.map((b) => b.id))
    const porCategoria = catMatch ? base.filter((b) => b.categorySlug === catMatch.slug && !ids.has(b.id)) : []
    const juntos = [...directos, ...porCategoria]
    if (juntos.length) return { results: juntos, catSugerida: catMatch, sinExacto: false }
    return { results: base, catSugerida: catMatch, sinExacto: true }
  }, [businesses, q, cat, openOnly])

  const openCount = useMemo(() => businesses.filter((b) => b.estado && b.estado.open).length, [businesses])

  // Solo categorías que tienen al menos un negocio.
  const cats = categorias.filter((c) => counts[c.slug])

  return (
    <div>
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="#DCB24A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
          style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
          <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Busca por nombre, servicio o lugar…"
          aria-label="Buscar en el directorio"
          style={{
            width: '100%', boxSizing: 'border-box',
            padding: '14px 16px 14px 44px',
            background: 'rgba(242,237,227,.05)',
            border: '1px solid rgba(242,237,227,.16)',
            borderRadius: 12, color: '#F6F0E0', fontSize: 16, outline: 'none',
          }}
        />
      </div>

      {openCount > 0 && (
        <button
          type="button"
          onClick={() => setOpenOnly((v) => !v)}
          aria-pressed={openOnly}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer',
            padding: '9px 15px', borderRadius: 9999, marginBottom: 14,
            fontSize: 14, fontWeight: 700,
            border: openOnly ? '1px solid #3A8C4E' : '1px solid rgba(58,140,78,.5)',
            background: openOnly ? '#3A8C4E' : 'rgba(58,140,78,.12)',
            color: openOnly ? '#fff' : '#7CC98A',
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: openOnly ? '#fff' : '#3A8C4E' }} />
          Abierto ahora
          <span style={{ fontSize: 12, fontWeight: 800, opacity: 0.75 }}>{openCount}</span>
        </button>
      )}

      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 20 }}>
        <Chip active={cat === 'all'} onClick={() => setCat('all')} label="Todos" n={businesses.length} />
        {cats.map((c) => (
          <Chip key={c.slug} active={cat === c.slug} onClick={() => setCat(c.slug)} label={c.nombre} n={counts[c.slug]} />
        ))}
      </div>

      <p style={{ color: '#DCB24A', margin: '0 0 16px', fontSize: 13, fontWeight: 600, letterSpacing: '0.04em' }}>
        {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
      </p>

      {(sinExacto || (catSugerida && q.trim())) && (
        <p style={{ color: 'rgba(242,237,227,.7)', margin: '-6px 0 16px', fontSize: 14, lineHeight: 1.5 }}>
          {sinExacto
            ? <>No hay un negocio con «{q.trim()}» todavía. Te mostramos lo que hay en el pueblo{catSugerida ? <>; también puedes ver la guía de <Link href={`/categoria/${catSugerida.slug}`} style={{ color: '#DCB24A' }}>{catSugerida.nombre}</Link></> : ''}.</>
            : <>Incluye todo lo de <Link href={`/categoria/${catSugerida.slug}`} style={{ color: '#DCB24A' }}>{catSugerida.nombre}</Link>.</>}
        </p>
      )}

      {results.length === 0 ? (
        <p style={{ color: 'rgba(242,237,227,.55)', marginTop: 8 }}>
          No hay negocios con este filtro. Quita «Abierto ahora» o cambia de categoría.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {results.map((b) => (
            <Link key={b.id} href={`/negocio/${b.slug}?ref=directorio`} className="cat-card">
              <div className="cat-card-info">
                <strong>{b.name}</strong>
                {b.badge && (
                  <span style={{ marginLeft: 8, fontSize: 12, background: '#C59B1C', color: '#fff', padding: '2px 8px', borderRadius: 999 }}>
                    {b.badge}
                  </span>
                )}
                <div style={{ color: 'rgba(242,237,227,.55)', fontSize: 13, marginTop: 4 }}>{b.category}</div>
                {b.estado && (
                  <div style={{ marginTop: 8 }}><OpenBadge estado={b.estado} size="sm" /></div>
                )}
                {b.address && (
                  <div style={{ color: 'rgba(242,237,227,.55)', fontSize: 14, marginTop: 4 }}>📍 {b.address}</div>
                )}
                {b.brands.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                    {b.brands.map((br) => <BrandTile key={br} brand={br} size={24} />)}
                  </div>
                )}
              </div>
              {b.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="cat-thumb" src={b.photo} alt={b.name} />
              ) : (
                <div className="cat-thumb-ph" aria-hidden="true">🏛️</div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function Chip({ active, onClick, label, n }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap',
        padding: '8px 14px', borderRadius: 9999, cursor: 'pointer',
        fontSize: 14, fontWeight: 600,
        border: active ? '1px solid #F58529' : '1px solid rgba(242,237,227,.18)',
        background: active ? '#F58529' : 'transparent',
        color: active ? '#241A10' : '#F0E8D4',
        transition: 'background .18s ease,color .18s ease,border-color .18s ease',
      }}
    >
      {label}
      <span style={{ fontSize: 12, fontWeight: 800, opacity: active ? 0.7 : 0.5 }}>{n}</span>
    </button>
  )
}
