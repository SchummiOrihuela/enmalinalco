'use client'
import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

// Cambia de negocio dentro de la misma cuenta y da de alta otro. Cada negocio
// lleva su plan y su cobro. En computadora abre un menú; en celular, una hoja
// que sube desde abajo. `negocios`: [{ id, nombre, foto, vistasMes, visible }].
export default function SelectorNegocio({ negocios, actual }) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [destino, setDestino] = useState(null)
  const [cambiando, startTransition] = useTransition()
  const caja = useRef(null)
  const boton = useRef(null)

  useEffect(() => {
    if (!abierto) return
    // Al abrir, el foco entra a la lista (en el negocio actual).
    const panel = caja.current?.querySelector('.sn-panel')
    ;(panel?.querySelector('[aria-current]') || panel?.querySelector('button'))?.focus()
    const fuera = (e) => { if (!caja.current?.contains(e.target)) setAbierto(false) }
    const tecla = (e) => {
      if (e.key === 'Escape') { setAbierto(false); boton.current?.focus(); return }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const items = [...(panel?.querySelectorAll('button') || [])]
      const i = items.indexOf(document.activeElement)
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  function ir(id) {
    setAbierto(false)
    if (id === actual) { boton.current?.focus(); return }
    setDestino(id)
    startTransition(() => router.push(`/dashboard?negocio=${id}`))
  }

  const n = negocios.find((x) => x.id === (cambiando ? destino : actual))

  return (
    <div className="sn" ref={caja}>
      <style>{CSS}</style>
      <button type="button" ref={boton} className="sn-btn" aria-expanded={abierto} aria-controls="sn-panel"
        aria-busy={cambiando} onClick={() => setAbierto((v) => !v)}>
        <Foto n={n} />
        <span className="sn-txt">
          <span className="sn-sobre">{cambiando ? 'Abriendo…' : n ? 'Estás administrando' : 'Alta de negocio'}</span>
          <span className="sn-nombre">{n?.nombre || 'Negocio nuevo'}</span>
        </span>
        <span className="sn-accion">{negocios.length > 1 ? 'Cambiar' : 'Mis negocios'}</span>
        <svg className="sn-flecha" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 15 5 5 5-5" /><path d="m7 9 5-5 5 5" /></svg>
      </button>

      {abierto && (
        <>
          <div className="sn-velo" onClick={() => setAbierto(false)} />
          <div className="sn-panel" id="sn-panel" role="group" aria-label="Mis negocios">
            <p className="sn-titulo">Mis negocios</p>
            <ul className="sn-lista">
              {negocios.map((x) => (
                <li key={x.id}>
                  <button type="button" className="sn-item" aria-current={x.id === actual || undefined} onClick={() => ir(x.id)}>
                    <Foto n={x} />
                    <span className="sn-txt">
                      <span className="sn-nombre">{x.nombre}</span>
                      <span className="sn-meta">
                        <span className={`sn-punto${x.visible ? ' on' : ''}`} aria-hidden="true" />
                        {x.visible ? `Visible · ${x.vistasMes} ${x.vistasMes === 1 ? 'vista' : 'vistas'} este mes` : 'Aún no es visible'}
                      </span>
                    </span>
                    {x.id === actual && (
                      <svg className="sn-ok" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="sn-item sn-nuevo" onClick={() => ir('nuevo')}>
              <span className="sn-foto sn-mas" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
              </span>
              <span className="sn-txt">
                <span className="sn-nombre">Agregar otro negocio</span>
                <span className="sn-meta">Con tu mismo correo. Cada uno lleva su propio plan.</span>
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function Foto({ n }) {
  if (n?.foto) return <img className="sn-foto" src={n.foto} alt="" />
  return <span className="sn-foto" aria-hidden="true">{n?.nombre?.[0]?.toUpperCase() || '+'}</span>
}

const CSS = `
.sn{position:relative;z-index:40;margin:0 0 30px}
.sn:has(.sn-panel){z-index:1300}
.sn button{font-family:inherit;cursor:pointer;text-align:left}
.sn-btn{display:flex;align-items:center;gap:16px;width:100%;padding:12px 20px 12px 12px;border-radius:18px;
  background:linear-gradient(180deg,rgba(246,240,224,.10),rgba(246,240,224,.05));color:#F6F0E0;
  border:1px solid rgba(220,178,74,.34);box-shadow:0 12px 34px rgba(0,0,0,.18);transition:border-color .2s ease,background-color .2s ease}
.sn-btn:hover,.sn-btn[aria-expanded=true]{border-color:rgba(231,200,106,.75);background-color:rgba(246,240,224,.05)}
.sn button:focus-visible{outline:2px solid #E7C86A;outline-offset:2px}
.sn-foto{flex:none;width:56px;height:56px;border-radius:12px;object-fit:cover;display:flex;align-items:center;justify-content:center;
  background:#2F5540;color:#E7C86A;font:500 26px/1 'Cormorant Garamond',Georgia,serif}
.sn-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.sn-sobre{font-size:12.5px;color:rgba(246,240,224,.72)}
.sn-nombre{font:500 23px/1.15 'Cormorant Garamond',Georgia,serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sn-btn .sn-nombre{font-size:28px}
.sn-accion{font-size:13.5px;font-weight:600;color:#E7C86A}
.sn-flecha{flex:none;color:#E7C86A}
.sn-btn[aria-busy=true]{opacity:.7}
.sn-velo{display:none}
.sn-panel{position:absolute;left:0;right:0;top:calc(100% + 8px);padding:10px;border-radius:18px;background:#F6F0E0;color:#25201A;
  box-shadow:0 24px 60px rgba(0,0,0,.42);animation:snBaja .18s ease-out}
.sn-titulo{display:none}
.sn-lista{list-style:none;margin:0;padding:0;max-height:min(52vh,420px);overflow-y:auto}
.sn-item{display:flex;align-items:center;gap:14px;width:100%;padding:10px 14px 10px 10px;border:0;border-radius:12px;background:transparent;color:inherit;transition:background-color .15s ease}
.sn-item:hover{background:#EDE4CE}
.sn-item[aria-current]{background:#EDE4CE}
.sn button.sn-item:focus-visible{outline-color:#3A6B47;outline-offset:-2px}
.sn-item .sn-foto{width:48px;height:48px;border-radius:10px;font-size:22px}
.sn-item .sn-nombre{font-size:20px}
.sn-meta{display:flex;align-items:center;gap:7px;font-size:13px;line-height:1.4;color:rgba(37,32,26,.74)}
.sn-punto{flex:none;width:8px;height:8px;border-radius:50%;border:1.5px solid #8A7F6C}
.sn-punto.on{background:#3A6B47;border-color:#3A6B47}
.sn-ok{flex:none;color:#3A6B47}
.sn-nuevo{margin-top:8px;position:relative}
.sn-nuevo::before{content:'';position:absolute;left:10px;right:10px;top:-5px;border-top:1px solid rgba(37,32,26,.14)}
.sn-item .sn-mas{background:transparent;border:1.5px dashed #B98A16;color:#8A640A}
@keyframes snBaja{from{opacity:0;transform:translateY(-6px)}}
@keyframes snSube{from{transform:translateY(100%)}}
@media (max-width:640px){
  .sn-btn{gap:13px;padding-right:16px}
  .sn-accion{display:none}
  .sn-btn .sn-nombre{font-size:24px}
  .sn-velo{display:block;position:fixed;inset:0;background:rgba(14,22,16,.62)}
  .sn-panel{position:fixed;top:auto;bottom:0;padding:22px 12px calc(16px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;animation:snSube .26s cubic-bezier(.2,.8,.25,1)}
  .sn-titulo{display:block;margin:0 10px 12px;font:500 26px/1.1 'Cormorant Garamond',Georgia,serif}
  .sn-lista{max-height:56vh}
  .sn-item{padding-block:12px}
}
@media (prefers-reduced-motion:reduce){.sn-panel{animation:none}}
`
