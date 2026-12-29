'use client'
import { useEffect, useRef, useState } from 'react'
import { slugDeCategoria } from '@/lib/categorias'
import { GRUPOS, MINIMO, PERIODO, grupoDe } from '@/lib/demanda'
import { PLANS } from '@/lib/plans'
import { WHATSAPP_REGISTRO, CORREO_SOPORTE } from '@/lib/contacto'
import { registrarPaso } from '@/lib/embudo'
import { createClient } from '@/lib/supabaseBrowser'
import { applyVisible } from '@/lib/visibility'

// Ventana "lo que la gente busca y tú te pierdes", por grupo de lo que más busca el turista.
// Los números son reales, salen de src/lib/demanda.js y son SOLO del grupo elegido. Lo ÚNICO
// estimado son los posibles clientes, siempre con su supuesto (1%) a la vista.

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const utc = (iso) => new Date(`${iso}T00:00:00Z`)
const mas = (iso, n) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return d }
const corta = (d) => `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`
const conDia = (d) => `${DIAS[d.getUTCDay()]} ${corta(d)}`
const CORTE = `Del ${corta(utc(PERIODO.desde))} al ${corta(utc(PERIODO.hasta))}`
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

export default function DemandaGiro({ inicial, onCerrar }) {
  const [slug, setSlug] = useState(() => grupoDe(inicial).slug)
  const [visibles, setVisibles] = useState(null)
  const cerrarRef = useRef(null)
  const caja = useRef(null)

  const g = grupoDe(slug)
  const medido = g.total >= MINIMO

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

  const negocios = visibles && suma(g.cats.map((c) => visibles[c] || 0))
  const mensaje = `Hola, vi las búsquedas de ${g.nombre} en enmalinalco.com y quiero que mi negocio aparezca ahí.`
  const contacto = WHATSAPP_REGISTRO
    ? `https://wa.me/${WHATSAPP_REGISTRO}?text=${encodeURIComponent(mensaje)}`
    : `mailto:${CORREO_SOPORTE}?subject=${encodeURIComponent('Quiero registrar mi negocio')}&body=${encodeURIComponent(mensaje)}`

  return (
    <div className="dg" ref={caja} role="dialog" aria-modal="true" aria-labelledby="dg-t" onClick={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
      <style>{CSS}</style>
      <button ref={cerrarRef} type="button" className="dg-x" aria-label="Cerrar" onClick={onCerrar}>✕</button>
      <div className="dg-box">
        <h2 id="dg-t">Esto tecleó la gente. <em>¿Te encontró a ti?</em></h2>
        <div className="dg-chips" role="group" aria-label="Elige qué buscan">
          {GRUPOS.map((x) => (
            <button key={x.slug} type="button" className="dg-chip" aria-pressed={slug === x.slug} onClick={() => setSlug(x.slug)}>{x.nombre}</button>
          ))}
        </div>

        <div className="dg-dos">
          <div>
            <Buscador key={slug} g={g} />
            {g.total ? (
              <div className="dg-total">
                <Contador key={slug} n={g.total} />
                <p>veces {g.ajeno || <>salió enmalinalco.com en Google por <strong>{g.nombre}</strong>.</>}
                  <span>{CORTE}. {g.propio ? `La nuestra de ${g.nombre} salió ${num(g.propio)}.` : ''}</span></p>
              </div>
            ) : (
              <div className="dg-total dg-sin">
                <b>Sin cifra todavía</b>
                <p>Google sí completa estas frases, pero aún no podemos medir cuántas veces se buscan. No te vamos a inventar un número.</p>
              </div>
            )}
          </div>
          {g.frases ? <Frases g={g} /> : <Sugeridas g={g} />}
        </div>

        <Golpe g={g} medido={medido} negocios={negocios} />

        {medido && <Ritmo key={slug} g={g} />}
        {g.frases && <Sugeridas g={g} />}
        <Donde g={g} />

        <section className="dg-card">
          <h3>Con tu plan, esto mismo lo ves de <em>tu</em> negocio</h3>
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
          Fuente: Google Search Console{g.bing === undefined ? '' : ', Bing Webmaster Tools'} y Google Analytics. Son apariciones en resultados, no personas: alguien puede buscar varias veces. {g.nota ? `${g.nota} ` : ''}
          Google oculta las frases poco comunes. {g.horas ? `Las horas son del ${corta(utc(PERIODO.horasDesde))} al ${corta(utc(PERIODO.horasHasta))}, hora de Malinalco.` : ''}
        </p>
      </div>
    </div>
  )
}

// El golpe: el momento más fuerte del grupo y lo que valía captar el 1%.
function Golpe({ g, medido, negocios }) {
  const uno = Math.floor((g.total || 0) / 100)
  const [f, h, n] = g.pico || []
  const semana = medido && !g.pico && RITMOS.semana.series(g).reduce((a, b) => (b.n > a.n ? b : a))
  return (
    <section className="dg-golpe" aria-live="polite">
      {g.pico && <p>El <strong>{conDia(utc(f))}, de {hora(h)} a {hora(h + 4)}</strong>, buscaron {g.nombre} y salimos <strong>{veces(n)}</strong>.</p>}
      {semana && <p>Los <strong>{semana.t}</strong> es cuando más buscan dónde dormir: <strong>{num(semana.n)} de {num(g.total)}</strong>.</p>}
      {medido && <p className="dg-uno">Con sólo el 1% de esas {num(g.total)} veces, hubieras tenido <b>{uno}</b> {uno === 1 ? 'posible cliente nuevo' : 'posibles clientes nuevos'} en 4 semanas.</p>}
      {!medido && <p className="dg-uno">“{g.google[0]}”, “{g.google[1]}”, “{g.google[2]}”: eso ya lo buscan en Google.</p>}
      {negocios !== null && (
        <p className="dg-no">{negocios === 0
          ? <><em>Y no te encontraron.</em> Hoy hay 0 negocios de {g.nombre} en el directorio.</>
          : <><em>¿Te encontró a ti?</em> Hoy {negocios === 1 ? 'hay 1 negocio' : `hay ${negocios} negocios`} de {g.nombre} en el directorio. Si no eres tú, no.</>}</p>
      )}
      {medido && <p className="dg-chico">El 1% es un supuesto, no una promesa.</p>}
    </section>
  )
}

function Ritmo({ g }) {
  const [ritmo, setRitmo] = useState(g.horas ? 'hora' : 'semana')
  return (
    <section className="dg-card">
      <div className="dg-fila">
        <h3>¿Cuándo buscan {g.nombre}?</h3>
        <div className="dg-seg" role="group" aria-label="Ver por">
          {Object.entries(RITMOS).filter(([k]) => k !== 'hora' || g.horas).map(([k, r]) => (
            <button key={k} type="button" aria-pressed={ritmo === k} onClick={() => setRitmo(k)}>{r.boton}</button>
          ))}
        </div>
      </div>
      <Barras key={ritmo} d={g} ritmo={ritmo} />
    </section>
  )
}

// Frases que Google completa solo. No traen cantidad: nunca ponerles número.
function Sugeridas({ g }) {
  return (
    <section className="dg-card">
      <h3>{g.frases ? 'Y esto también lo completa Google solo' : 'Esto lo completa Google solo'}</h3>
      <ul className="dg-sug">{g.google.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="dg-chico">Google sugiere lo que la gente suele buscar, pero no dice cuántas veces. Consultado el {corta(utc(PERIODO.sugeridas))}.</p>
    </section>
  )
}

function Donde({ g }) {
  const filas = [
    ['Google', g.propio || g.total, 'veces salimos'],
    ['Bing', g.bing, 'veces salimos'],
    ['ChatGPT', g.chatgpt, 'visitas nos mandó'],
    ['Gemini', 0, 'visitas nos mandó'],
    ['Claude', 0, 'visitas nos mandó'],
  ]
  return (
    <section className="dg-card">
      <h3>¿Dónde salió enmalinalco.com por {g.nombre}?</h3>
      <ul className="dg-donde">
        {filas.map(([t, n, q]) => <li key={t}><span>{t}</span><b>{n === undefined ? '–' : num(n)}</b><small>{n === undefined ? 'sin medir' : q}</small></li>)}
      </ul>
      <p className="dg-chico">Google y Bing: {CORTE.toLowerCase()}. ChatGPT, Gemini y Claude no publican qué les preguntan; sólo vemos las visitas que mandan, desde el {corta(utc(PERIODO.iaDesde))}.</p>
    </section>
  )
}

// Caja de búsqueda que "teclea" búsquedas reales, con el día y la hora en que se hicieron.
// Sin búsquedas medidas, teclea las que Google sugiere y lo dice.
function Buscador({ g }) {
  const lista = g.tecleos
    ? g.tecleos.map(([f, h, t]) => ({ t, que: 'Búsqueda real', cuando: ` en Google · ${conDia(utc(f))}, ${hora(h)}` }))
    : g.google.map((t) => ({ t, que: 'Google lo completa solo', cuando: '' }))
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
      <p aria-hidden="true"><b>{b.que}</b>{b.cuando}</p>
      <ul className="dg-sr">{lista.map((x) => <li key={x.t}>{x.t}{x.cuando}</li>)}</ul>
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

function Frases({ g: d }) {
  const max = Math.max(...d.frases.map(([, n]) => n))
  return (
    <section className="dg-card dg-frases">
      <h3>Así lo escriben en Google</h3>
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
.dg{position:fixed;inset:0;z-index:700;overflow-y:auto;overscroll-behavior:contain;padding:5vh 16px;background:rgba(5,10,7,.78);backdrop-filter:blur(10px);font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#F3EEE2}
.dg *{box-sizing:border-box}
.dg p,.dg h2,.dg h3,.dg ul{margin:0;padding:0}.dg ul{list-style:none}
.dg button{font:inherit;color:inherit;cursor:pointer}
.dg button:focus-visible,.dg a:focus-visible{outline:3px solid #DCB24A;outline-offset:2px}
.dg-x{position:fixed;top:12px;right:14px;z-index:2;width:44px;height:44px;border-radius:50%;font-size:18px;border:1px solid rgba(246,240,224,.3);background:#0F1A13}
.dg-box{position:relative;max-width:940px;margin:0 auto;padding:44px;border-radius:24px;background:radial-gradient(90% 420px at 50% 0,#1D3226,#111D16);border:1px solid rgba(220,178,74,.4);box-shadow:0 40px 120px rgba(0,0,0,.55);display:grid;gap:22px;animation:dgIn .35s cubic-bezier(.2,.7,.3,1)}
.dg-box>*{min-width:0}
@keyframes dgIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.dg h2{font-family:'Cormorant Garamond',Georgia,serif;font-weight:400;font-size:clamp(32px,5.4vw,50px);line-height:1.05;letter-spacing:-.01em;padding-right:44px}
.dg h2 em{color:#A8D6B0}
.dg h3{font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;font-weight:500;line-height:1.2}.dg h3 em{color:#F0D77A}
.dg-chips{display:flex;gap:8px;overflow-x:auto;padding:3px 3px 8px;scrollbar-width:thin;scrollbar-color:rgba(220,178,74,.4) transparent}
.dg-chip{flex:none;min-height:40px;padding:0 15px;border-radius:999px;border:1px solid rgba(220,178,74,.35);background:none;font-size:14px;font-weight:500;transition:background .2s,border-color .2s}
.dg-chip:hover{border-color:#DCB24A}
.dg-chip[aria-pressed=true]{background:#DCB24A;border-color:#DCB24A;color:#1F1A12}
.dg-dos{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:stretch}.dg-dos>*{min-width:0}
.dg-input{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 18px;border-radius:999px;background:#fff;color:#202124;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.25}
.dg-input svg{flex:none}.dg-input i{display:inline-block;width:2px;height:1.1em;margin-left:1px;vertical-align:-.15em;background:#4285F4;animation:dgCur 1s steps(2) infinite}
@keyframes dgCur{50%{opacity:0}}
.dg-bus p{margin:9px 0 0 18px;font-size:13px;color:rgba(243,238,226,.75)}.dg-bus p b{color:#A8D6B0}
.dg-total{margin-top:18px}
.dg-n{display:block;font-family:'Fraunces',Georgia,serif;font-weight:500;font-size:clamp(56px,11vw,82px);line-height:1;color:#F0D77A}
.dg-total p{margin-top:6px;font-size:15.5px;line-height:1.5}.dg-total p>span{display:block;font-size:13px;color:rgba(243,238,226,.7)}
.dg-card{padding:24px;border-radius:18px;background:rgba(243,238,226,.035);border:1px solid rgba(243,238,226,.1)}
.dg-frases ul{display:grid;gap:12px;margin-top:14px}
.dg-frases li{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:14px;line-height:1.35}
.dg-frases li b{font-variant-numeric:tabular-nums}
.dg-frases li i{grid-column:1/-1;height:4px;margin-top:3px;border-radius:0 4px 4px 0;background:#C9A24A}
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
.dg-golpe{display:grid;gap:12px;padding:34px;border-radius:18px;border:1px solid rgba(240,215,122,.45);background:linear-gradient(135deg,#8E3415,#5E200E);color:#fff}
.dg-golpe p{font-size:17px;line-height:1.5}.dg-golpe strong{font-weight:800}
.dg-golpe .dg-uno{font-family:'Fraunces',Georgia,serif;font-weight:400;font-size:clamp(24px,3.8vw,36px);line-height:1.22}
.dg-uno b{font-size:2em;font-weight:500;line-height:.85;color:#F0D77A}
.dg-no em{font-style:normal;font-weight:800}
.dg-golpe .dg-chico{font-size:13px;color:#fff}
.dg-sin b{display:block;font-family:'Fraunces',Georgia,serif;font-weight:500;font-size:clamp(30px,6vw,40px);line-height:1.1;color:#F0D77A}
.dg-sug{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 12px!important}
.dg-sug li{padding:8px 14px;border-radius:999px;background:#fff;color:#202124;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.3}
.dg-donde{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:14px 0 12px!important}
.dg-donde li{display:grid;align-content:start;gap:4px;padding-left:14px;border-left:1px solid rgba(220,178,74,.35);font-size:14px;font-weight:500}
.dg-donde b{font-family:'Fraunces',Georgia,serif;font-weight:500;font-size:28px;line-height:1.1;color:#F0D77A}
.dg-donde small{font-size:12px;font-weight:400;color:rgba(243,238,226,.7)}
.dg-chico{font-size:12.5px;line-height:1.55;color:rgba(243,238,226,.7)}
.dg-planes{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:14px!important}
.dg-planes li{font-size:14px;line-height:1.5;color:rgba(243,238,226,.85)}
.dg-planes li span{display:block;margin-bottom:4px;font-weight:700;color:#F3EEE2}
.dg-planes li em{font-family:'Cormorant Garamond',Georgia,serif;font-size:21px;font-weight:600;color:#F0D77A;margin-right:5px}
.dg-pie{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dg-pie a{display:flex;align-items:center;justify-content:center;min-height:50px;padding:0 18px;border-radius:999px;font-size:15px;font-weight:700;text-align:center;text-decoration:none}
.dg-go{background:#DCB24A;color:#1F1A12}.dg-wa{border:1px solid rgba(111,220,148,.6);color:#8FE3AB}
.dg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(min-width:721px){.dg-chips{flex-wrap:wrap;overflow:visible}}
@media(max-width:720px){
  .dg{padding:0;background:#111D16;backdrop-filter:none}.dg-box{box-shadow:none;gap:18px;padding:26px 16px calc(24px + env(safe-area-inset-bottom));border:0;border-radius:0}
  .dg-chips{margin-inline:-16px;padding-inline:16px;scrollbar-width:none}
  .dg-dos,.dg-planes{grid-template-columns:minmax(0,1fr)}.dg-planes{gap:12px}
  .dg-planes li span{margin-bottom:0}
  .dg-seg{display:flex;width:100%}.dg-seg button{flex:1;padding:0 6px}
  .dg-donde{grid-template-columns:repeat(6,1fr)}.dg-donde li{grid-column:span 2}.dg-donde li:nth-child(-n+2){grid-column:span 3}
  .dg-card{padding:20px 18px}.dg h3{font-size:22px}.dg-golpe{padding:26px 20px}.dg-pie{grid-template-columns:1fr}
}
@media(prefers-reduced-motion:reduce){.dg-box,.dg-barras i,.dg-input i{animation:none}}
`
