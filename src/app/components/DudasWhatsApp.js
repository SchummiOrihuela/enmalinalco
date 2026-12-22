'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { PLANS, FOUNDERS, DIAS_GRACIA, precioFundador, fmtPrecio } from '@/lib/plans'
import { registrarPaso } from '@/lib/embudo'
import { WHATSAPP_REGISTRO, CORREO_SOPORTE } from '@/lib/contacto'

// WhatsApp flotante: resuelve las dudas para registrarse ANTES de escribir.
// Solo en la portada y en /login, que es donde decide el dueño de un negocio.
// La `key` de cada duda se guarda en el embudo: no la cambies al reescribir el texto.
const RUTAS = ['/', '/login']

const precio = (k) => FOUNDERS.active ? `$${fmtPrecio(precioFundador(k))}` : `$${PLANS[k].price}`

const DUDAS = [
  {
    key: 'costo',
    tema: 'los costos y qué incluye cada plan',
    q: '¿Cuánto cuesta y qué incluye?',
    a: (
      <>
        {FOUNDERS.active && (
          <p className="dw-nota">Precio Fundadores: −{FOUNDERS.descuento}% tus primeros {FOUNDERS.mesesDescuento} meses, para los primeros 50 negocios. Después, precio normal.</p>
        )}
        <ul>
          {[
            ['malinalli', 'Tu ficha con WhatsApp directo, mapa, horarios y 3 fotos.'],
            ['cuauhtli', 'Sales antes en tu categoría, 10 fotos y consejos cada semana para vender más.'],
            ['ocelotl', 'Primer lugar, artículo propio y reporte mensual.'],
          ].map(([k, texto]) => (
            <li key={k}>
              <span className="dw-plan"><em>{PLANS[k].name}</em><span>{FOUNDERS.active && <s>${PLANS[k].price}</s>} <strong>{precio(k)}</strong> /mes</span></span>
              {texto}
            </li>
          ))}
        </ul>
        <p className="dw-anual"><strong>¿Prefieres pagar el año?</strong> Pagas 10 meses y recibes 12: ${fmtPrecio(PLANS.malinalli.priceAnual)}, ${fmtPrecio(PLANS.cuauhtli.priceAnual)} o ${fmtPrecio(PLANS.ocelotl.priceAnual)}. No se suma con Fundadores.</p>
      </>
    ),
  },
  {
    key: 'facebook_maps',
    tema: 'qué gano si ya tengo Facebook o Google Maps',
    q: '¿Y si ya tengo Facebook o Google?',
    a: <p>No los cambias, los sumas. Aquí llega gente que está planeando su visita a Malinalco y te escribe directo, sin comisiones. Además, tu reporte Ojo de Jaguar te dice cuántos te vieron, cuántos te contactaron y qué mejorar.</p>,
  },
  {
    key: 'cancelar',
    tema: 'los plazos y la cancelación',
    q: '¿Hay plazo forzoso? ¿Cómo cancelo?',
    a: <p>No hay plazo forzoso. Cancelas tú mismo: entra a tu panel, toca “Cancelar mi plan” y confirma. No se te vuelve a cobrar y tu ficha sigue visible hasta terminar lo que ya pagaste, y {DIAS_GRACIA} días más. Si pagaste el año, los meses restantes no se reembolsan.</p>,
  },
  {
    key: 'requisitos',
    tema: 'qué necesito para aparecer',
    q: '¿Qué necesito y cuánto tarda?',
    a: <p>Un correo, tu WhatsApp, tu ubicación, tu horario y al menos una foto. Armar la ficha toma unos 10 minutos y sales publicado en cuanto se confirma tu pago con tarjeta.</p>,
  },
  {
    key: 'ayuda',
    tema: 'ayuda para registrar mi negocio',
    q: '¿Me ayudan a registrarme?',
    a: <p>Claro, no necesitas saber de tecnología. No hay contraseñas y una guía te lleva paso a paso. Si te atoras, escríbenos y te ayudamos a registrar tu negocio.</p>,
  },
]

function LogoWhatsApp({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

export default function DudasWhatsApp() {
  const ruta = usePathname()
  const esPortada = ruta === '/'
  const [visible, setVisible] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const [duda, setDuda] = useState(null)
  const boton = useRef(null)

  // En la portada aparece al bajar un poco, para no tapar el buscador.
  useEffect(() => {
    if (!esPortada) return
    const onScroll = () => setVisible(window.scrollY > 500)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [esPortada])

  // Primeros pasos del embudo en la portada (su HTML no es JSX: se escucha aquí).
  useEffect(() => {
    if (!esPortada) return
    const onClick = (e) => {
      if (e.target.closest?.('a[href="#negocios"]')) registrarPaso('interes')
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [esPortada])

  useEffect(() => {
    if (!abierto) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setAbierto(false)
      boton.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [abierto])

  if (!RUTAS.includes(ruta)) return null

  const actual = DUDAS.find((d) => d.key === duda)
  const mensaje = `Hola, quiero registrar mi negocio en enmalinalco.com.${actual ? ` Tengo una duda sobre ${actual.tema}.` : ''}`
  const enlace = WHATSAPP_REGISTRO
    ? `https://wa.me/${WHATSAPP_REGISTRO}?text=${encodeURIComponent(mensaje)}`
    : `mailto:${CORREO_SOPORTE}?subject=${encodeURIComponent('Quiero registrar mi negocio')}&body=${encodeURIComponent(mensaje)}`

  const alternar = (key) => {
    const abrir = duda !== key
    setDuda(abrir ? key : null)
    if (abrir) registrarPaso('duda', key)
  }

  return (
    <div className={`dw${!esPortada || visible || abierto ? ' dw-on' : ''}`}>
      <style>{CSS}</style>
      {abierto && (
        <div className="dw-panel" id="dw-panel" role="dialog" aria-label="Dudas para registrar tu negocio">
          <div className="dw-head">
            <div>
              <strong>¿Quieres registrar tu negocio?</strong>
              <span>Resuelve tus dudas en un minuto</span>
            </div>
            <button type="button" className="dw-x" aria-label="Cerrar dudas" onClick={() => { setAbierto(false); boton.current?.focus() }}>✕</button>
          </div>
          <div className="dw-list">
            {DUDAS.map((d) => (
              <div key={d.key} className="dw-item">
                <button type="button" className="dw-q" aria-expanded={duda === d.key} aria-controls={`dw-${d.key}`} onClick={() => alternar(d.key)}>
                  {d.q}<span aria-hidden="true">{duda === d.key ? '−' : '+'}</span>
                </button>
                <div className="dw-a" id={`dw-${d.key}`} hidden={duda !== d.key}>{d.a}</div>
              </div>
            ))}
          </div>
          <div className="dw-pie">
            <a className="dw-go" href={enlace} target={WHATSAPP_REGISTRO ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => registrarPaso('whatsapp', duda || '')}>
              {WHATSAPP_REGISTRO ? <><LogoWhatsApp size={18} /> Escríbenos por WhatsApp</> : 'Escríbenos por correo'}
            </a>
            {esPortada && (
              <a className="dw-reg" href="#negocios" onClick={() => setAbierto(false)}>Ya me decidí: registrar mi negocio →</a>
            )}
          </div>
        </div>
      )}
      <button ref={boton} type="button" className="dw-btn" aria-expanded={abierto} aria-controls="dw-panel" aria-label="Dudas para registrar tu negocio" onClick={() => setAbierto(!abierto)}>
        <LogoWhatsApp size={24} />
        <span className="dw-t">¿Dudas para registrarte?</span>
      </button>
    </div>
  )
}

// z-index 98: debajo del menú móvil (99), el header (100) y las ventanas (600+).
// Va a la izquierda porque a la derecha vive "Volver arriba".
const CSS = `
.dw{position:fixed;left:clamp(14px,4vw,34px);bottom:calc(clamp(18px,4vw,34px) + env(safe-area-inset-bottom));z-index:98;
  font-family:'Plus Jakarta Sans',system-ui,sans-serif;opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity .3s,transform .3s,visibility .3s}
.dw-on{opacity:1;visibility:visible;transform:none}
.dw button{font-family:inherit;cursor:pointer}
.dw-btn{display:flex;align-items:center;justify-content:center;gap:10px;height:52px;min-width:52px;padding:0 18px 0 14px;border-radius:999px;
  background:#1C3B28;color:#6FDC94;border:1px solid rgba(111,220,148,.45);box-shadow:0 8px 24px rgba(0,0,0,.32)}
.dw-btn:hover{background:#24492F}
.dw-t{font-size:14px;font-weight:600;color:#F2EDE3;white-space:nowrap}
.dw-panel{position:absolute;left:0;bottom:64px;width:min(360px,calc(100vw - 28px));max-height:min(560px,calc(100dvh - 180px));
  display:flex;flex-direction:column;overflow:hidden;border-radius:18px;background:#F6F0E0;color:#25201A;box-shadow:0 20px 60px rgba(0,0,0,.45)}
.dw-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 10px 14px 18px;background:#1C3B28;color:#F2EDE3}
.dw-head strong{display:block;font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;font-weight:500;line-height:1.15;margin-bottom:3px}
.dw-head span{font-size:13px;color:rgba(242,237,227,.75)}
.dw-x{flex:none;width:40px;height:40px;margin:-6px 0 0;border:0;background:none;color:#F2EDE3;font-size:16px}
.dw-list{overflow-y:auto;overscroll-behavior:contain;flex:1;min-height:0}
.dw-item+.dw-item{border-top:1px solid rgba(37,32,26,.12)}
.dw-q{display:flex;width:100%;justify-content:space-between;align-items:center;gap:12px;min-height:50px;padding:12px 18px;border:0;background:none;
  color:#25201A;text-align:left;font-size:14.5px;font-weight:600;line-height:1.35}
.dw-q span{flex:none;font-size:20px;font-weight:400;color:#3A6B47}
.dw-a{padding:0 18px 14px;font-size:14px;line-height:1.55;color:#4A4238}
.dw-a p{margin:0}
.dw-a ul{margin:0;padding:0;list-style:none;display:grid;gap:12px}
.dw-plan{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;white-space:nowrap}
.dw-plan em{font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;font-weight:600;color:#25201A}
.dw-plan strong{font-size:16px;color:#1C3B28}
.dw-plan s{color:#766D60}
.dw-a .dw-nota{margin-bottom:12px;padding:9px 12px;border-radius:10px;background:rgba(220,178,74,.18);font-size:13px;line-height:1.45}
.dw-a .dw-anual{margin-top:12px;font-size:13px}
.dw-pie{padding:12px 16px 8px;border-top:1px solid rgba(37,32,26,.12)}
.dw-reg{display:flex;align-items:center;justify-content:center;min-height:44px;font-size:14px;font-weight:600;color:#1C3B28;text-decoration:none}
.dw-reg:hover{text-decoration:underline}
.dw-go{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:999px;background:#1F7A45;color:#fff;
  font-size:15px;font-weight:700;text-decoration:none}
.dw-go:hover{background:#19683A}
.dw button:focus-visible,.dw a:focus-visible{outline:3px solid #DCB24A;outline-offset:2px}
@media(max-width:768px){.dw-btn{width:52px;padding:0}.dw-t{display:none}}
@media(prefers-reduced-motion:reduce){.dw{transition:none}}
`
