'use client'
import { useEffect, useRef, useState } from 'react'
import { CATEGORIAS, slugDeCategoria } from '@/lib/categorias'
import { GIROS, PUEBLO, PERIODO } from '@/lib/demanda'
import { PLANS } from '@/lib/plans'
import { WHATSAPP_REGISTRO, CORREO_SOPORTE } from '@/lib/contacto'
import { registrarPaso } from '@/lib/embudo'
import { createClient } from '@/lib/supabaseBrowser'
import { applyVisible } from '@/lib/visibility'

// Ventana "lo que la gente busca y tú te pierdes", por giro del directorio.
// Los números son reales y salen de src/lib/demanda.js. Lo ÚNICO estimado son los
// posibles clientes, y siempre con su supuesto a la vista.

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const utc = (iso) => new Date(`${iso}T00:00:00Z`)
const mas = (iso, n) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return d }
const corta = (d) => `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`
const conDia = (d) => `${DIAS[d.getUTCDay()]} ${corta(d)}`
const hora = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
const num = (n) => n.toLocaleString('es-MX')
const suma = (a) => a.reduce((x, y) => x + y, 0)
const veces = (n) => `${num(n)} ${n === 1 ? 'vez' : 'veces'}`
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const RITMOS = {
  dia: { boton: 'Día a día', series: (d) => d.dias.map((n, i) => ({ n, t: conDia(mas(PERIODO.desde, i)) })), ejes: () => [corta(utc(PERIODO.desde)), corta(utc(PERIODO.hasta))] },
  semana: {
    boton: 'Día de la semana',
    // De lunes a domingo; `dias` empieza en domingo.
    series: (d) => [1, 2, 3, 4, 5, 6, 0].map((w) => ({ n: suma(d.dias.filter((_, i) => i % 7 === w)), t: DIAS[w], e: DIAS[w].slice(0, 3) })),
  },
  hora: { boton: 'Hora', series: (d) => d.horas.map((n, h) => ({ n, t: `de ${hora(h)} a ${hora((h + 1) % 24)}` })), ejes: () => ['12 am', '6 am', '12 pm', '6 pm', '11 pm'] },
}

// Cuántas de cada búsqueda terminan en cliente: lo elige el dueño, no nosotros.
const SUPUESTOS = [100, 50, 20]

export default function DemandaGiro({ inicial, onCerrar }) {
  const [slug, setSlug] = useState(inicial)
  const [ritmo, setRitmo] = useState('dia')
  const [supuesto, setSupuesto] = useState(50)
  const [visibles, setVisibles] = useState(null)
  const cerrarRef = useRef(null)
  const caja = useRef(null)

  const cat = CATEGORIAS.find((c) => c.slug === slug)
  const giro = GIROS[slug]
  const d = giro || PUEBLO
  const nombre = giro?.nombre || cat?.nombre || 'Todo Malinalco'

  useEffect(() => {
    const antes = document.activeElement
    document.body.classList.add('hiw-open')
    cerrarRef.current?.focus()
    return () => { document.body.classList.remove('hiw-open'); antes?.focus?.() }
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') return onCerrar()
      if (e.key !== 'Tab') return
      const f = [...caja.current.querySelectorAll('button,a[href]')]
      const [primero, ultimo] = [f[0], f[f.length - 1]]
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus() }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onCerrar])

  useEffect(() => {
    registrarPaso('demanda', slug)
    caja.current?.querySelector('[aria-pressed="true"].dg-chip')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [slug])

  // Cuántos negocios hay hoy en cada giro. Sin red, la línea no sale.
  useEffect(() => {
    let vivo = true
    applyVisible(createClient().from('businesses').select('category')).then(({ data }) => {
      if (!vivo || !data) return
      const n = {}
      for (const b of data) { const k = slugDeCategoria(b.category); n[k] = (n[k] || 0) + 1 }
      setVisibles(n)
    }, () => {})
    return () => { vivo = false }
  }, [])

  const enGiro = cat && visibles ? visibles[slug] || 0 : null
  const mensaje = `Hola, vi las búsquedas de ${cat ? nombre : 'Malinalco'} en enmalinalco.com y quiero que mi negocio aparezca ahí.`
  const contacto = WHATSAPP_REGISTRO
    ? `https://wa.me/${WHATSAPP_REGISTRO}?text=${encodeURIComponent(mensaje)}`
    : `mailto:${CORREO_SOPORTE}?subject=${encodeURIComponent('Quiero registrar mi negocio')}&body=${encodeURIComponent(mensaje)}`

  return (
    <div className="dg" ref={caja} role="dialog" aria-modal="true" aria-labelledby="dg-t" onClick={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
      <style>{CSS}</style>
      <button ref={cerrarRef} type="button" className="dg-x" aria-label="Cerrar" onClick={onCerrar}>✕</button>
      <div className="dg-box">
        <h2 id="dg-t">Esto tecleó la gente. <em>¿Te encontró a ti?</em></h2>
        <div className="dg-chips" role="group" aria-label="Elige tu giro">
          {[{ slug: 'pueblo', nombre: 'Todo Malinalco' }, ...CATEGORIAS].map((c) => (
            <button key={c.slug} type="button" className="dg-chip" aria-pressed={slug === c.slug} onClick={() => setSlug(c.slug)}>
              {GIROS[c.slug]?.nombre || c.nombre}
            </button>
          ))}
        </div>

        {cat && !giro && (
          <p className="dg-aviso">De <strong>{nombre}</strong> todavía medimos pocas búsquedas y no te vamos a inventar un número. Esto es lo que busca la gente que viene a Malinalco, y que puede pasar por tu negocio.</p>
        )}

        <div className="dg-dos">
          <div>
            <Buscador key={slug} d={d} />
            <div className="dg-total">
              <Contador key={slug} n={d.total} />
              <p>veces salió enmalinalco.com en Google cuando alguien buscó {giro ? <strong>{nombre}</strong> : 'algo de Malinalco'}.
                <span>Del {corta(utc(PERIODO.desde))} al {corta(utc(PERIODO.hasta))}{d.bing ? `. En Bing, otras ${num(d.bing)}` : ''}.</span></p>
            </div>
          </div>
          <Frases d={d} titulo={giro ? 'Así lo escriben en Google' : '¿Qué piensan hacer en Malinalco?'} />
        </div>

        <section className="dg-card">
          <div className="dg-fila">
            <h3>{giro ? '¿Cuándo te buscan?' : '¿Cuándo buscan?'}</h3>
            <div className="dg-seg" role="group" aria-label="Ver por">
              {Object.entries(RITMOS).map(([k, r]) => (
                <button key={k} type="button" aria-pressed={ritmo === k} onClick={() => setRitmo(k)}>{r.boton}</button>
              ))}
            </div>
          </div>
          <Barras key={slug + ritmo} d={d} ritmo={ritmo} />
        </section>

        <section className="dg-card dg-pierdes">
          <h3>¿Y los clientes que te estás perdiendo?</h3>
          {giro && (
            <>
              <div className="dg-calc">
                <div className="dg-seg" role="group" aria-label="Supón que te escribe">
                  {SUPUESTOS.map((s) => <button key={s} type="button" aria-pressed={supuesto === s} onClick={() => setSupuesto(s)}>1 de cada {s}</button>)}
                </div>
                <p>Si te escribiera <strong>1 de cada {supuesto}</strong>, serían <b aria-live="polite">≈ {num(Math.floor(giro.total / supuesto))}</b> posibles clientes en 4 semanas, directo a tu WhatsApp.</p>
              </div>
              <p className="dg-chico">Es una estimación, no una promesa: tú eliges el supuesto.</p>
            </>
          )}
          {enGiro !== null && (
            <p className="dg-hoy">{enGiro === 0
              ? <>Hoy en el directorio hay <strong>0 negocios</strong> de {nombre}. Quien busca, no encuentra a quién escribirle. <strong>Sé el primero.</strong></>
              : <>Hoy en el directorio {enGiro === 1 ? <>hay <strong>1 negocio</strong></> : <>hay <strong>{enGiro} negocios</strong></>} de {nombre}. Los mensajes les llegan a ellos.</>}</p>
          )}
        </section>

        <section className="dg-card">
          <h3>Esto es del pueblo. Con tu plan, lo ves de <em>tu</em> negocio</h3>
          <ul className="dg-planes">
            {[
              ['malinalli', 'Cuántos te vieron, cuántos te escribieron y tus mejores días.'],
              ['cuauhtli', 'A qué hora y de qué ciudad te buscan, y qué hacer para vender más.'],
              ['ocelotl', 'Qué historia o evento te trajo cada visita, y tu reporte en PDF.'],
            ].map(([k, t]) => <li key={k}><span><em>{PLANS[k].name}</em> ${PLANS[k].price}/mes</span>{t}</li>)}
          </ul>
        </section>

        <div className="dg-pie">
          <a className="dg-go" href="#negocios" onClick={onCerrar}>Quiero que me encuentren</a>
          <a className="dg-wa" href={contacto} target={WHATSAPP_REGISTRO ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => registrarPaso('whatsapp', 'demanda')}>
            {WHATSAPP_REGISTRO ? 'Escríbenos por WhatsApp' : 'Escríbenos por correo'}
          </a>
        </div>
        <p className="dg-chico dg-fuente">
          Fuente: Google Search Console{d.bing ? ' y Bing Webmaster Tools' : ''}, datos de enmalinalco.com. Son apariciones en resultados, no personas: alguien puede buscar varias veces. {d.nota ? `${d.nota} ` : ''}
          Google oculta las frases poco comunes. Las horas son del {corta(utc(PERIODO.horasDesde))} al {corta(utc(PERIODO.horasHasta))}, hora de Malinalco.
        </p>
      </div>
    </div>
  )
}

// Caja de búsqueda que "teclea" búsquedas reales, con el día y la hora en que se hicieron.
function Buscador({ d }) {
  const lista = [
    ...d.tecleos.map(([f, h, t]) => ({ t, donde: 'Google', cuando: `${conDia(utc(f))}, ${hora(h)}` })),
    ...(d.tecleosBing || []).map((t) => ({ t, donde: 'Bing' })),
  ]
  const [i, setI] = useState(0)
  const [k, setK] = useState(0)
  const b = lista[i]
  useEffect(() => {
    if (quieto()) {
      const id = setTimeout(() => setI((i + 1) % lista.length), 4000)
      return () => clearTimeout(id)
    }
    const fin = k >= b.t.length
    const id = setTimeout(() => {
      if (fin) { setI((i + 1) % lista.length); setK(0) } else setK(k + 1)
    }, fin ? 2200 : 45)
    return () => clearTimeout(id)
  }, [i, k, b.t.length, lista.length])
  const texto = typeof window !== 'undefined' && quieto() ? b.t : b.t.slice(0, k)
  return (
    <div className="dg-bus">
      <div className="dg-input" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f6368" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
        <span>{texto}<i /></span>
      </div>
      <p aria-hidden="true"><b>Búsqueda real</b> en {b.donde}{b.cuando ? ` · ${b.cuando}` : ''}</p>
      <ul className="dg-sr">{lista.map((x) => <li key={x.t}>{x.t} ({x.donde}{x.cuando ? `, ${x.cuando}` : ''})</li>)}</ul>
    </div>
  )
}

function Contador({ n }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf
    const t0 = performance.now()
    const dur = quieto() ? 0 : 900
    const paso = (t) => {
      const p = dur ? Math.min(1, Math.max(0, (t - t0) / dur)) : 1
      setV(Math.round(n * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [n])
  return <b className="dg-n"><span aria-hidden="true">{num(v)}</span><span className="dg-sr">{num(n)}</span></b>
}

function Frases({ d, titulo }) {
  const max = Math.max(...d.frases.map(([, n]) => n))
  return (
    <section className="dg-card dg-frases">
      <h3>{titulo}</h3>
      <ul>
        {d.frases.map(([t, n]) => (
          <li key={t}><span>{t}</span><b>{num(n)}</b><i style={{ width: `${Math.max(2, (n / max) * 100)}%` }} /></li>
        ))}
      </ul>
    </section>
  )
}

function Barras({ d, ritmo }) {
  const r = RITMOS[ritmo]
  const s = r.series(d)
  const max = Math.max(...s.map((x) => x.n))
  const pico = s.findIndex((x) => x.n === max)
  const [sel, setSel] = useState(pico)
  const semanas = [0, 7, 14, 21].map((i) => suma(d.dias.slice(i, i + 7)))
  const mejor = semanas.indexOf(Math.max(...semanas))
  return (
    <>
      <p className="dg-lee" aria-live="polite">{sel === pico && <span>Pico</span>}<strong>{s[sel].t}</strong>: {veces(s[sel].n)}</p>
      <div className="dg-barras">
        {s.map((x, i) => (
          <button key={x.t} type="button" aria-label={`${x.t}: ${veces(x.n)}`} aria-pressed={i === sel} className={i === pico ? 'pk' : ''}
            onClick={() => setSel(i)} onPointerEnter={() => setSel(i)}>
            <i style={{ height: `${Math.max(2, (x.n / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className={`dg-eje${r.ejes ? '' : ' dg-eje7'}`} aria-hidden="true">{(r.ejes ? r.ejes() : s.map((x) => x.e)).map((t) => <span key={t}>{t}</span>)}</div>
      {ritmo === 'dia' && <p className="dg-sem">Semana más fuerte: <strong>{corta(mas(PERIODO.desde, mejor * 7))} al {corta(mas(PERIODO.desde, mejor * 7 + 6))}</strong>, {veces(semanas[mejor])}.</p>}
    </>
  )
}

const CSS = `
.dg{position:fixed;inset:0;z-index:700;overflow-y:auto;overscroll-behavior:contain;padding:4vh 16px;background:rgba(6,12,8,.8);font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#F3EEE2}
.dg *{box-sizing:border-box}
.dg p,.dg h2,.dg h3,.dg ul{margin:0;padding:0}.dg ul{list-style:none}
.dg button{font:inherit;color:inherit;cursor:pointer}
.dg button:focus-visible,.dg a:focus-visible{outline:3px solid #DCB24A;outline-offset:2px}
.dg-x{position:fixed;top:12px;right:14px;z-index:2;width:44px;height:44px;border-radius:50%;font-size:18px;border:1px solid rgba(246,240,224,.3);background:#0F1A13}
.dg-box{position:relative;max-width:940px;margin:0 auto;padding:30px;border-radius:22px;background:#13211A;border:1px solid rgba(220,178,74,.35);display:grid;gap:16px;animation:dgIn .35s cubic-bezier(.2,.7,.3,1)}
.dg-box>*{min-width:0}
@keyframes dgIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.dg h2{font-family:'Cormorant Garamond',Georgia,serif;font-weight:400;font-size:clamp(28px,5vw,40px);line-height:1.1;padding-right:44px}
.dg h2 em{color:#A8D6B0}
.dg h3{font-size:15px;font-weight:700;line-height:1.35}.dg h3 em{color:#F0D77A}
.dg-chips{display:flex;gap:8px;overflow-x:auto;padding:3px 3px 8px;scrollbar-width:thin;scrollbar-color:rgba(220,178,74,.4) transparent}
.dg-chip{flex:none;min-height:40px;padding:0 15px;border-radius:999px;border:1px solid rgba(243,238,226,.25);background:none;font-size:14px;font-weight:600}
.dg-chip[aria-pressed=true]{background:#DCB24A;border-color:#DCB24A;color:#1F1A12}
.dg-aviso{font-size:14px;line-height:1.55;color:rgba(243,238,226,.85)}
.dg-dos{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:stretch}.dg-dos>*{min-width:0}
.dg-input{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 18px;border-radius:999px;background:#fff;color:#202124;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.25}
.dg-input svg{flex:none}.dg-input i{display:inline-block;width:2px;height:1.1em;margin-left:1px;vertical-align:-.15em;background:#4285F4;animation:dgCur 1s steps(2) infinite}
@keyframes dgCur{50%{opacity:0}}
.dg-bus p{margin:9px 0 0 18px;font-size:13px;color:rgba(243,238,226,.75)}.dg-bus p b{color:#A8D6B0}
.dg-total{margin-top:18px}
.dg-n{display:block;font-family:'Fraunces',Georgia,serif;font-weight:500;font-size:clamp(56px,11vw,82px);line-height:1;color:#F0D77A}
.dg-total p{margin-top:6px;font-size:15.5px;line-height:1.5}.dg-total p>span{display:block;font-size:13px;color:rgba(243,238,226,.7)}
.dg-card{padding:18px;border-radius:16px;background:rgba(243,238,226,.05);border:1px solid rgba(243,238,226,.1)}
.dg-frases ul{display:grid;gap:12px;margin-top:14px}
.dg-frases li{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:14px;line-height:1.35}
.dg-frases li b{font-variant-numeric:tabular-nums}
.dg-frases li i{grid-column:1/-1;height:7px;border-radius:0 4px 4px 0;background:#C9A24A}
.dg-fila{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.dg-seg{display:inline-flex;padding:3px;border-radius:999px;background:rgba(0,0,0,.3)}
.dg-seg button{min-height:38px;padding:0 13px;border:0;border-radius:999px;background:none;font-size:13px;font-weight:600;white-space:nowrap}
.dg-seg button[aria-pressed=true]{background:#F3EEE2;color:#1F1A12}
.dg-lee{margin:14px 0 10px!important;font-size:15px}.dg-lee strong{display:inline-block}.dg-lee strong::first-letter{text-transform:uppercase}
.dg-lee span{margin-right:8px;padding:2px 9px;border-radius:999px;background:#F0D77A;color:#1F1A12;font-size:12px;font-weight:700}
.dg-barras{display:flex;gap:2px;height:120px}
.dg-barras button{flex:1;min-width:0;height:100%;padding:0;border:0;background:none;display:flex;align-items:flex-end}
.dg-barras i{display:block;width:100%;border-radius:4px 4px 0 0;background:#7D6A38;transform-origin:bottom;animation:dgSube .5s cubic-bezier(.2,.7,.3,1)}
.dg-barras .pk i{background:#F0D77A}.dg-barras button[aria-pressed=true]:not(.pk) i{background:#C9A24A}
@keyframes dgSube{from{transform:scaleY(0)}to{transform:none}}
.dg-eje{display:flex;justify-content:space-between;margin-top:6px;font-size:12px;color:rgba(243,238,226,.7)}.dg-eje7 span{flex:1;text-align:center}
.dg-sem{margin-top:10px!important;font-size:14px;color:rgba(243,238,226,.85)}
.dg-pierdes{border-color:rgba(222,106,62,.55);background:rgba(222,106,62,.1)}
.dg-calc{display:flex;align-items:center;gap:18px;margin-top:12px}.dg-calc .dg-seg{flex:none}
.dg-calc p{font-size:15.5px;line-height:1.5}.dg-calc p b{font-family:'Fraunces',Georgia,serif;font-weight:600;font-size:34px;line-height:1;color:#F3B499;white-space:nowrap}
.dg-chico{font-size:12.5px;line-height:1.55;color:rgba(243,238,226,.7)}.dg-calc+.dg-chico{margin-top:6px}
.dg-hoy{margin-top:12px!important;font-size:15px;line-height:1.5}
.dg-planes{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:14px!important}
.dg-planes li{font-size:14px;line-height:1.5;color:rgba(243,238,226,.85)}
.dg-planes li span{display:block;margin-bottom:4px;font-weight:700;color:#F3EEE2}
.dg-planes li em{font-family:'Cormorant Garamond',Georgia,serif;font-size:21px;font-weight:600;color:#F0D77A;margin-right:5px}
.dg-pie{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dg-pie a{display:flex;align-items:center;justify-content:center;min-height:50px;padding:0 18px;border-radius:999px;font-size:15px;font-weight:700;text-align:center;text-decoration:none}
.dg-go{background:#DCB24A;color:#1F1A12}.dg-wa{border:1px solid rgba(111,220,148,.6);color:#8FE3AB}
.dg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(max-width:720px){
  .dg{padding:0;background:#13211A}.dg-box{padding:22px 16px calc(24px + env(safe-area-inset-bottom));border:0;border-radius:0}
  .dg-chips{margin-inline:-16px;padding-inline:16px;scrollbar-width:none}
  .dg-dos,.dg-planes{grid-template-columns:minmax(0,1fr)}.dg-planes{gap:12px}
  .dg-planes li span{margin-bottom:0}
  .dg-seg{display:flex;width:100%}.dg-seg button{flex:1;padding:0 6px}
  .dg-calc{display:grid;gap:12px}.dg-pie{grid-template-columns:1fr}
}
@media(prefers-reduced-motion:reduce){.dg-box,.dg-barras i,.dg-input i{animation:none}}
`
