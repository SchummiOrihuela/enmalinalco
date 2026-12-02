'use client'

import { useState, useEffect, useCallback } from 'react'

// Galería de la ficha pública: mosaico (1 grande + 4) en escritorio, carrusel
// deslizable en celular y, al tocar, un visor a pantalla completa (lightbox) con carrusel para pasar fotos.
export default function PhotoGallery({ photos }) {
  const list = photos || []
  const [abierta, setAbierta] = useState(null) // índice de la foto abierta, o null
  const [dir, setDir] = useState(0)            // dirección del último cambio (para animar)

  const [actual, setActual] = useState(0)     // foto visible en el carrusel móvil
  const [toque, setToque] = useState(null)     // inicio del deslizamiento en el visor
  const abrir = (i) => { setDir(0); setAbierta(i) }
  function onCarScroll(e) {
    const el = e.currentTarget
    const w = el.firstChild ? el.firstChild.offsetWidth + 8 : 1
    setActual(Math.min(list.length - 1, Math.max(0, Math.round(el.scrollLeft / w))))
  }

  const cerrar = useCallback(() => setAbierta(null), [])
  const anterior = useCallback(() => {
    setDir(-1)
    setAbierta((i) => (i === null ? i : (i - 1 + list.length) % list.length))
  }, [list.length])
  const siguiente = useCallback(() => {
    setDir(1)
    setAbierta((i) => (i === null ? i : (i + 1) % list.length))
  }, [list.length])

  // Teclado: Esc cierra, ← → navegan.
  useEffect(() => {
    if (abierta === null) return
    function onKey(e) {
      if (e.key === 'Escape') cerrar()
      else if (e.key === 'ArrowLeft') anterior()
      else if (e.key === 'ArrowRight') siguiente()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [abierta, cerrar, anterior, siguiente])

  if (list.length === 0) return null

  return (
    <>
      <style>{`
        /* Escritorio: mosaico (1 grande + hasta 4 chicas) */
        .pg-mos{display:grid;gap:8px;margin-top:24px;height:440px;border-radius:16px;overflow:hidden}
        .pg-mos.n1{grid-template-columns:1fr}
        .pg-mos.n2{grid-template-columns:1fr 1fr}
        .pg-mos.n3{grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr}
        .pg-mos.n4{grid-template-columns:2fr 1fr 1fr;grid-template-rows:1fr 1fr}
        .pg-mos.n4 .pg-t:nth-child(4){grid-column:2 / span 2}
        .pg-mos.n5{grid-template-columns:2fr 1fr 1fr;grid-template-rows:1fr 1fr}
        .pg-mos .pg-t:first-child{grid-row:1 / span 2}
        .pg-mos.n1 .pg-t:first-child,.pg-mos.n2 .pg-t:first-child{grid-row:auto}
        .pg-t{position:relative;padding:0;border:none;cursor:zoom-in;overflow:hidden;line-height:0;
          background:#2a3a2c}
        .pg-t img{width:100%;height:100%;object-fit:cover;display:block;
          transition:transform .6s cubic-bezier(.2,.8,.25,1),filter .35s ease}
        @media (hover:hover){.pg-t:hover img{transform:scale(1.04);filter:brightness(.88)}}
        .pg-todas{position:absolute;right:16px;bottom:16px;display:inline-flex;align-items:center;gap:8px;
          padding:9px 16px;border-radius:10px;border:1px solid rgba(37,32,26,.15);
          background:#F6F0E0;color:#25201A;font:600 13.5px/1 'Plus Jakarta Sans',system-ui,sans-serif;
          cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.28);transition:transform .2s ease}
        .pg-todas:hover{transform:translateY(-2px)}
        .pg-wrap{position:relative}
        /* Celular: carrusel deslizable con la siguiente foto asomando */
        .pg-car{display:none}
        @media (max-width:720px){
          .pg-mos{display:none}
          .pg-car{display:flex;gap:8px;margin:20px -20px 0;padding:0 20px;overflow-x:auto;
            scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}
          .pg-car::-webkit-scrollbar{display:none}
          .pg-car .pg-t{flex:0 0 86%;aspect-ratio:4/3;border-radius:14px;scroll-snap-align:center}
          .pg-car.solo .pg-t{flex-basis:100%}
          .pg-cnt{position:absolute;right:30px;bottom:12px;font:600 12px/1 'Plus Jakarta Sans',system-ui,sans-serif;
            color:#F6F0E0;background:rgba(10,14,11,.55);backdrop-filter:blur(4px);padding:6px 11px;border-radius:999px;
            pointer-events:none;letter-spacing:.04em}
          .pg-todas{display:none}
        }
        @media (min-width:721px){.pg-cnt{display:none}}

        .pg-overlay{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;
          justify-content:center;background:rgba(10,14,11,0.94);
          animation:pgFade .28s ease both}
        .pg-figure{max-width:92vw;max-height:86vh;border-radius:10px;object-fit:contain;
          box-shadow:0 20px 70px rgba(0,0,0,0.55);animation:pgZoom .38s cubic-bezier(.2,.8,.25,1) both}
        .pg-figure.dir-1{animation:pgSlideR .38s cubic-bezier(.2,.8,.25,1) both}
        .pg-figure.dir--1{animation:pgSlideL .38s cubic-bezier(.2,.8,.25,1) both}
        .pg-nav{position:fixed;top:50%;transform:translateY(-50%);display:inline-flex;
          align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;
          border:1px solid rgba(240,232,212,0.22);background:rgba(240,232,212,0.08);
          color:#F0E8D4;cursor:pointer;z-index:2;backdrop-filter:blur(4px);
          transition:background .25s ease,border-color .25s ease,transform .25s ease}
        .pg-nav:hover{background:rgba(220,178,74,0.9);border-color:transparent;color:#25201A}
        .pg-count{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);
          font-size:13px;font-weight:600;letter-spacing:.06em;color:#F0E8D4;
          background:rgba(0,0,0,0.38);padding:6px 15px;border-radius:9999px;
          font-family:'Cormorant Garamond',Georgia,serif}
        @keyframes pgFade{from{opacity:0}to{opacity:1}}
        @keyframes pgZoom{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:scale(1)}}
        @keyframes pgSlideR{from{opacity:0;transform:translateX(34px)}to{opacity:1;transform:translateX(0)}}
        @keyframes pgSlideL{from{opacity:0;transform:translateX(-34px)}to{opacity:1;transform:translateX(0)}}
      `}</style>

      <div className="pg-wrap">
        <div className={`pg-mos n${Math.min(list.length, 5)}`}>
          {list.slice(0, 5).map((p, i) => (
            <button key={p.id} type="button" className="pg-t" onClick={() => abrir(i)}
              aria-label={`Ver foto ${i + 1} de ${list.length}`}>
              <img src={p.url} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
            </button>
          ))}
        </div>
        <div className={`pg-car${list.length === 1 ? ' solo' : ''}`} onScroll={onCarScroll}>
          {list.map((p, i) => (
            <button key={p.id} type="button" className="pg-t" onClick={() => abrir(i)}
              aria-label={`Ver foto ${i + 1} de ${list.length}`}>
              <img src={p.url} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
            </button>
          ))}
        </div>
        {list.length > 1 && <span className="pg-cnt">{actual + 1} / {list.length}</span>}
        {list.length > 5 && (
          <button type="button" className="pg-todas" onClick={() => abrir(0)}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="10" y="3" width="5" height="5" rx="1"/><rect x="17" y="3" width="4" height="5" rx="1"/><rect x="3" y="10" width="5" height="5" rx="1"/><rect x="10" y="10" width="5" height="5" rx="1"/><rect x="17" y="10" width="4" height="5" rx="1"/><rect x="3" y="17" width="5" height="4" rx="1"/><rect x="10" y="17" width="5" height="4" rx="1"/><rect x="17" y="17" width="4" height="4" rx="1"/></svg>
            Ver las {list.length} fotos
          </button>
        )}
      </div>

      {abierta !== null && (
        <div className="pg-overlay" onClick={cerrar}
          onTouchStart={(e) => setToque(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (toque === null) return
            const dx = e.changedTouches[0].clientX - toque
            setToque(null)
            if (Math.abs(dx) > 45) { if (dx < 0) siguiente(); else anterior() }
          }}>
          <button
            type="button" onClick={cerrar} aria-label="Cerrar"
            className="pg-nav" style={{ top: 18, right: 18, transform: 'none' }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>

          {list.length > 1 && (
            <button
              type="button" className="pg-nav" style={{ left: 18 }}
              onClick={(e) => { e.stopPropagation(); anterior() }} aria-label="Foto anterior"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
          )}

          <img
            key={abierta}
            src={list[abierta].url}
            alt=""
            className={`pg-figure dir-${dir}`}
            onClick={(e) => e.stopPropagation()}
          />

          {list.length > 1 && (
            <button
              type="button" className="pg-nav" style={{ right: 18 }}
              onClick={(e) => { e.stopPropagation(); siguiente() }} aria-label="Foto siguiente"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          )}

          {list.length > 1 && (
            <span className="pg-count">{abierta + 1} / {list.length}</span>
          )}
        </div>
      )}
    </>
  )
}
