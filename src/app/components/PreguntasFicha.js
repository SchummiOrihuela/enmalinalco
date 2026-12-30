'use client'
import { useRef } from 'react'
import TrackedLink from '@/app/components/TrackedLink'

// Botón + ventana de preguntas frecuentes de una ficha. Las respuestas van en el HTML
// desde el servidor (la ventana solo está cerrada), así las leen Google y las IAs.
// <dialog> nativo: Escape, foco atrapado y regreso del foco al botón vienen incluidos.
export default function PreguntasFicha({ items, nombre, nota, bid, whatsapp }) {
  const ventana = useRef(null)
  if (!items.length) return null

  function abrir() {
    ventana.current.showModal()
    document.body.style.overflow = 'hidden'
    if (bid) window.gtag?.('event', 'preguntas_abiertas', { business_id: bid })
  }

  return (
    <>
      <style>{CSS}</style>
      <button type="button" className="pf-btn" aria-haspopup="dialog" onClick={abrir}>
        <span className="pf-ico" aria-hidden="true">?</span>
        <span className="pf-txt"><b>Preguntas frecuentes</b><small>{nota}</small></span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
      </button>
      <dialog
        ref={ventana}
        className="pf"
        aria-labelledby="pf-t"
        onClose={() => { document.body.style.overflow = '' }}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
      >
        <div className="pf-caja">
          <header>
            <div>
              <h2 id="pf-t">Preguntas frecuentes</h2>
              <p>{nombre}</p>
            </div>
            <button type="button" className="pf-x" aria-label="Cerrar" onClick={() => ventana.current.close()}>✕</button>
          </header>
          <div className="pf-lista">
            {items.map((x, i) => (
              <details key={i} open={i === 0}>
                <summary>{x.p}</summary>
                <p>{x.r}</p>
              </details>
            ))}
          </div>
          {whatsapp && (
            <footer>
              <span>¿Te quedó otra duda?</span>
              <TrackedLink bid={bid} kind="whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">Pregunta por WhatsApp</TrackedLink>
            </footer>
          )}
        </div>
      </dialog>
    </>
  )
}

const CSS = `
.pf-btn{display:flex;align-items:center;gap:14px;width:100%;margin-top:12px;padding:14px 18px;border-radius:14px;border:1px solid rgba(220,178,74,.35);background:#1C3B28;color:#F6F0E0;font:inherit;text-align:left;cursor:pointer;transition:border-color .2s,background .2s}
.pf-btn:hover{border-color:#DCB24A;background:#224630}
.pf-btn:focus-visible,.pf button:focus-visible,.pf a:focus-visible,.pf summary:focus-visible{outline:3px solid #DCB24A;outline-offset:2px}
.pf-ico{flex:none;width:38px;height:38px;display:grid;place-items:center;border-radius:50%;background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;font-weight:700;line-height:1}
.pf-txt{flex:1;min-width:0}.pf-txt b{display:block;font-size:16px}.pf-txt small{display:block;margin-top:1px;font-size:13px;color:rgba(246,240,224,.75)}
.pf-btn svg{flex:none;color:#DCB24A}
.pf{width:min(620px,calc(100vw - 32px));max-width:none;max-height:min(760px,86dvh);margin:auto;padding:0;border:1px solid rgba(220,178,74,.4);border-radius:24px;overflow:hidden;background:#F6F0E0;color:#25201A;font-family:'Plus Jakarta Sans',system-ui,sans-serif;box-shadow:0 40px 120px rgba(0,0,0,.55)}
.pf[open]{display:flex;animation:pfIn .3s cubic-bezier(.2,.7,.3,1)}
.pf::backdrop{background:rgba(5,10,7,.74);backdrop-filter:blur(8px)}
@keyframes pfIn{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
.pf-caja{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}
.pf header{flex:none;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:24px 20px 20px 28px;background:linear-gradient(160deg,#24492F,#1C3B28);color:#F6F0E0}
.pf h2{margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:32px;font-weight:500;line-height:1.05;color:#F6F0E0}
.pf header p{margin:6px 0 0;font-size:14px;font-weight:600;color:#E7C86A}
.pf-x{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid rgba(246,240,224,.3);background:none;color:#F6F0E0;font-size:16px;cursor:pointer}
.pf-lista{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 28px 14px}
.pf details{border-bottom:1px solid rgba(37,32,26,.13)}.pf details:last-child{border-bottom:0}
.pf summary{display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:44px;padding:16px 0;font-size:16px;font-weight:700;line-height:1.35;cursor:pointer;list-style:none}
.pf summary::-webkit-details-marker{display:none}
.pf summary::after{content:'';flex:none;width:9px;height:9px;margin-right:4px;border:solid #8A6410;border-width:0 2px 2px 0;transform:translateY(-3px) rotate(45deg);transition:transform .2s}
.pf details[open] summary::after{transform:translateY(2px) rotate(225deg)}
.pf details p{margin:0;padding:0 28px 18px 0;font-size:15px;line-height:1.6;color:rgba(37,32,26,.86);white-space:pre-line;overflow-wrap:anywhere}
.pf footer{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;padding:16px 28px calc(16px + env(safe-area-inset-bottom));border-top:1px solid rgba(37,32,26,.13);background:#EDE4CE;font-size:14.5px;font-weight:600}
.pf footer a{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 22px;border-radius:999px;background:#1C3B28;color:#F6F0E0;font-weight:700;text-decoration:none}
@media(max-width:600px){
  .pf{width:100%;max-height:88dvh;margin:auto 0 0;border-width:1px 0 0;border-radius:24px 24px 0 0}
  .pf header{padding:20px 14px 18px 20px}.pf-lista{padding-inline:20px}.pf footer{padding-inline:20px}.pf footer a{flex:1 1 100%}
}
@media(prefers-reduced-motion:reduce){.pf[open]{animation:none}.pf summary::after{transition:none}}
`
