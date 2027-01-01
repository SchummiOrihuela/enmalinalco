'use client'

// 🐆 Ojo de Jaguar — la inteligencia de negocio de En Malinalco ("Mirador").
// Cuatro pestañas y cada una contesta una pregunta del dueño:
//   Hoy (qué pasa y qué hago primero) · Clientes (cuándo, de dónde y por dónde llegan) ·
//   Dinero (lo generado, lo que se quedó en la mesa, la meta) · Qué publicar (por red).
// Lo que ve cada plan se decide con `tier`; el PDF y la distinción viven en reporteJaguar.js.
import { useState, useEffect, useRef, Fragment } from 'react'
import { createClient } from '@/lib/supabaseBrowser'
import { pesos, partirConsejo } from '@/lib/insights'
import EntradaOjo, { OjoVivo } from './EntradaOjo'
import { exportarReporte, compartirBadge } from './reporteJaguar'
import './mirador.css'

const RED_META = {
  instagram: { label: 'Instagram' },
  facebook: { label: 'Facebook' },
  whatsapp: { label: 'WhatsApp' },
  ficha: { label: 'Tu ficha' },
  contenido: { label: 'Contenido' },
}

const ORO = '#DCB24A'

// — Iconos de marca (SVG oficiales simplificados) para las redes —
function BrandIcon({ red, size = 17 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, style: { display: 'block', flexShrink: 0 } }
  if (red === 'instagram') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id="igGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#FEDA75" /><stop offset="0.35" stopColor="#FA7E1E" />
            <stop offset="0.6" stopColor="#D62976" /><stop offset="0.85" stopColor="#962FBF" /><stop offset="1" stopColor="#4F5BD5" />
          </linearGradient>
        </defs>
        <path fill="url(#igGrad)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
      </svg>
    )
  }
  if (red === 'facebook') {
    return (
      <svg {...common}>
        <path fill="#1877F2" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    )
  }
  if (red === 'whatsapp') {
    return (
      <svg {...common}>
        <path fill="#25D366" d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.413c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.82 9.82 0 001.558 5.306l-.999 3.648 3.93-1.033zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.767.967-.94 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.15-.174.199-.298.298-.497.1-.198.05-.371-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.84 12.84 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413z" />
      </svg>
    )
  }
  if (red === 'ficha') {
    return (
      <svg {...common} fill="none" stroke={ORO} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M7 9h6M7 13h10M7 17h7" />
      </svg>
    )
  }
  // contenido (calendario)
  return (
    <svg {...common} fill="none" stroke={ORO} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9h18M8 2.5v4M16 2.5v4" />
    </svg>
  )
}

const TRAZO = {
  bajar: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  compartir: <><circle cx="6" cy="12" r="2.5" /><circle cx="17.5" cy="5.5" r="2.5" /><circle cx="17.5" cy="18.5" r="2.5" /><path d="M8.3 10.8l7-4M8.3 13.2l7 4" /></>,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
  subir: <path d="m18 15-6-6-6 6" />,
  aviso: <><path d="M12 3.5L21.5 20h-19z" /><path d="M12 10v4.5M12 17.3v.1" /></>,
  candado: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
}
const Icono = ({ de, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TRAZO[de]}</svg>
)

const PESTANAS = [['hoy', 'Hoy'], ['clientes', 'Clientes'], ['dinero', 'Dinero'], ['publicar', 'Qué publicar']]
const IR = { fotos: 'Ir a mis fotos', contacto: 'Ir a mi contacto', negocio: 'Ir a mi ficha' }
const plural = (n, uno, varios) => `${Number(n).toLocaleString('es-MX')} ${n === 1 ? uno : varios}`

// Comparativo: qué das tú que Google Maps no.
const VS_GOOGLE = [
  'Une Instagram, Facebook y WhatsApp en un solo tablero',
  'Te compara contra tu categoría en Malinalco, no contra todo México',
  'Te dice qué historia o evento te trajo cada visita',
  'Lee tus datos y te dice qué hacer esta semana',
]

// Fecha corta y elegante en español: "Jue 20 nov". El día viene como YYYY-MM-DD.
function diaCorto(iso) {
  const d = new Date(`${iso}T12:00:00Z`)
  const t = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d)
  return t.replace(/\./g, '').replace(',', '').replace(/ de /g, ' ').replace(/^./, (c) => c.toUpperCase())
}

// El ojo dentro de un aro que marca la salud de la ficha (0 a 100).
const LARGO = 2 * Math.PI * 150
function Medidor({ score }) {
  return (
    <div className="mj-ojo">
      <svg className="mj-aro" viewBox="0 0 340 340" fill="none" aria-hidden="true">
        <defs><linearGradient id="mj-oro" x2="1" y2="1"><stop stopColor="#F8E7A8" /><stop offset=".5" stopColor="#DCB24A" /><stop offset="1" stopColor="#9A6F1C" /></linearGradient></defs>
        <circle cx="170" cy="170" r="150" stroke="rgba(246,240,224,0.1)" strokeWidth="5" />
        {score > 0 && <circle className="avance" cx="170" cy="170" r="150" stroke="url(#mj-oro)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={`${(LARGO * score) / 100} ${LARGO}`} transform="rotate(-90 170 170)" style={{ '--largo': (LARGO * score) / 100 }} />}
        {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M170 ${i % 5 ? 6 : 3}V10`} stroke={ORO} opacity={i % 5 ? 0.25 : 0.6} transform={`rotate(${i * 6} 170 170)`} />)}
      </svg>
      <OjoVivo id="mj" />
      <p><span className="mj-n">{score}</span><span className="s">salud de tu ficha</span></p>
    </div>
  )
}

// Hasta 3 días pico llevan su nombre (separados para que no se encimen); al tocar o
// pasar el cursor por cualquier barra, arriba se lee ese día.
function Tendencia({ serie }) {
  const [sel, setSel] = useState(null)
  const max = Math.max(1, ...serie.map((d) => d.vistas))
  const picos = []
  for (const x of serie.map((d, i) => ({ i, v: d.vistas })).filter((d) => d.v >= max / 2).sort((a, b) => b.v - a.v)) {
    if (picos.length < 3 && picos.every((p) => Math.abs(p - x.i) >= 7)) picos.push(x.i)
  }
  const total = serie.reduce((a, d) => a + d.vistas, 0)
  const contactos = serie.reduce((a, d) => a + d.contactos, 0)
  const elegir = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setSel(Math.min(serie.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * serie.length))))
  }
  const d = sel === null ? null : serie[sel]
  return (
    <>
      <p className="s">
        {d ? `${diaCorto(d.dia)}: ${plural(d.vistas, 'vista', 'vistas')}${d.contactos ? ` y ${plural(d.contactos, 'contacto', 'contactos')}` : ''}`
          : `${plural(total, 'vista', 'vistas')} en los últimos 30 días`}
      </p>
      <div className="mj-tend" role="img" onPointerMove={elegir} onPointerDown={elegir} onPointerLeave={() => setSel(null)}
        aria-label={`Vistas por día. Más movimiento: ${picos.map((i) => `${diaCorto(serie[i].dia)}, ${serie[i].vistas}`).join('; ') || 'sin vistas'}`}>
        {serie.map((x, i) => (
          <span key={x.dia} className={[x.vistas ? '' : 'cero', picos.includes(i) ? 'pico' : '', i === sel ? 'sel' : '', x.contactos ? 'con' : ''].join(' ')}>
            <i style={x.vistas ? { height: `${(x.vistas / max) * 100}%` } : undefined}>
              {picos.includes(i) && <b className={i < 4 ? 'ini' : i > serie.length - 5 ? 'fin' : ''}>{diaCorto(x.dia)}<small>{plural(x.vistas, 'vista', 'vistas')}</small></b>}
            </i>
          </span>
        ))}
      </div>
      <div className="mj-eje"><span>{diaCorto(serie[0].dia)}</span>{contactos > 0 && <span>Punto verde: te contactaron</span>}<span>Hoy</span></div>
    </>
  )
}

const HORAS = ['12 am', '3', '6', '9', '12 pm', '3', '6', '9']
function MapaHoras({ hm }) {
  return (
    <div className="mj-calor" role="img" aria-label={hm.mejorTexto ? `Más movimiento: ${hm.mejorTexto}` : 'Sin datos'}>
      <span />{HORAS.map((h, i) => <em key={i}>{h}</em>)}
      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
        <Fragment key={d}>
          <span>{hm.dias[d]}</span>
          {hm.bloques[d].map((n, b) => (
            <i key={b} title={`${hm.dias[d]} ${b * 3}–${b * 3 + 3} h: ${n}`} style={{ background: n ? `rgba(241,216,135,${0.16 + (0.84 * n) / hm.max})` : 'rgba(246,240,224,0.045)' }} />
          ))}
        </Fragment>
      ))}
    </div>
  )
}

const Barra = ({ nombre, pct, valor }) => (
  <div className="mj-barra">
    <div><span title={nombre}>{nombre}</span><b>{valor}</b></div>
    <span className="mj-riel"><i style={{ width: `${Math.max(2, pct)}%` }} /></span>
  </div>
)

const Candado = ({ plan, onClick, children }) => (
  <a href="#planes" onClick={onClick} className="mj-candado mj-ancho">
    <Icono de="candado" size={22} />
    <span>{children} <b>Mejorar a {plan}</b></span>
  </a>
)

export default function InsightsDrawer({ insights }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('hoy')
  const [red, setRed] = useState(null)
  const [arriba, setArriba] = useState(false)
  const capaRef = useRef(null)
  const panelRef = useRef(null)
  const { tier, titular, mes, diagnostico, seguimiento, salud, tasa, ranking, roi, oportunidad, recosPorRed, fase2, acciones, avisos, delMes, negocio, negocioId } = insights
  const [meta, setMeta] = useState(insights.meta)
  const [metaInput, setMetaInput] = useState('')
  const [editMeta, setEditMeta] = useState(false)
  const [savingMeta, setSavingMeta] = useState(false)

  async function guardarMeta() {
    const n = parseInt(metaInput, 10)
    if (!n || n < 1) return
    setSavingMeta(true)
    const supabase = createClient()
    const { error } = await supabase.from('businesses').update({ meta_contactos: n }).eq('id', negocioId)
    setSavingMeta(false)
    if (!error) {
      const actual = meta?.actual || 0
      setMeta({ meta: n, actual, sugerida: meta?.sugerida, pct: Math.min(100, Math.round((actual / n) * 100)) })
      setEditMeta(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const antes = document.activeElement
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      antes?.focus?.({ preventScroll: true })
    }
  }, [open])

  const cerrar = () => setOpen(false)
  const irA = (k) => { setTab(k); capaRef.current?.scrollTo({ top: 0 }) }
  const flechas = (e) => {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!paso) return
    const i = (PESTANAS.findIndex(([k]) => k === tab) + paso + PESTANAS.length) % PESTANAS.length
    irA(PESTANAS[i][0])
    e.currentTarget.children[i].focus()
  }

  const redes = recosPorRed ? Object.keys(recosPorRed).filter((k) => recosPorRed[k]?.length) : []
  const redActiva = red && redes.includes(red) ? red : redes[0]

  // Hora pico en la entrada: desde Cuāuhtli (igual que "¿A qué hora te buscan?") y con datos suficientes.
  const franja = tier >= 2 && fase2?.total >= 10 ? fase2.heatmap?.mejorCorto || null : null

  const hoy = () => {
    const [primera, ...resto] = acciones || []
    const p = primera && partirConsejo(primera.text)
    // El aviso de "te ven pero no te contactan" ya lo dice el titular.
    const alertasVivas = (avisos || []).filter((a) => a.clave !== 'tasa')
    return (
      <>
        <div className="mj-hero">
          {salud && <Medidor score={salud.score} />}
          <div>
            <p className="mj-ceja">{tier >= 2 ? 'La lectura de tu consultor' : 'Tus números'}</p>
            <h2 className="mj-titular">{titular.a} {titular.b && <em>{titular.b}</em>}</h2>
            {titular.sub && <p className="s">{titular.sub}</p>}
            <div className="mj-tri">
              <div><span className="mj-n">{delMes.vistas > 0 ? `+${delMes.vistas.toLocaleString('es-MX')}` : 0}</span><span className="s">vistas este mes</span></div>
              {tasa?.pct != null && <div><span className="mj-n">{tasa.pct}%</span><span className="s">te contacta</span></div>}
              {ranking && <div><span className="mj-n">N.º {ranking.pos}</span><span className="s">de {ranking.n} en tu categoría</span></div>}
            </div>
          </div>
        </div>
        <div className="mj-cuerpo">
          {alertasVivas.map((a, i) => <p key={i} className="mj-aviso mj-ancho"><Icono de="aviso" size={20} /><span>{a.text}</span></p>)}
          {p && (
            <div className="mj-paso mj-ancho">
              <div><p className="mj-ceja">Lo primero, hoy</p><h3>{p.titulo}</h3><p>{p.detalle}</p></div>
              {primera.ir
                ? <a className="mj-btn negro" href={`#sec-${primera.ir}`} onClick={cerrar}>{IR[primera.ir]} <Icono de="flecha" size={16} /></a>
                : tier >= 2 && <button type="button" className="mj-btn negro" onClick={() => { setRed(primera.red); irA('publicar') }}>Ver más consejos <Icono de="flecha" size={16} /></button>}
            </div>
          )}
          {resto.map((a, i) => {
            const c = partirConsejo(a.text)
            return <div key={i} className={resto.length === 1 ? 'mj-q mj-ancho' : 'mj-q'}><p className="mj-ceja">Acción {i + 2}</p><h3>{c.titulo}</h3><p className="s">{c.detalle}</p></div>
          })}
          {diagnostico && <Diagnostico diagnostico={diagnostico} tier={tier} onPlanes={cerrar} />}
          {seguimiento && <Seguimiento seguimiento={seguimiento} diagnostico={diagnostico} tier={tier} />}
          {tier === 1 && <Candado plan="Cuāuhtli" onClick={cerrar}>Tu consultor te dice qué hacer cada semana, tu lugar en la categoría y las alertas del mes.</Candado>}
        </div>
      </>
    )
  }

  const clientes = () => fase2 && (
    <div className="mj-cuerpo aire">
      <section className="mj-q mj-ancho">
        <h3>Tu tendencia</h3>
        {fase2.total > 0 ? <Tendencia serie={fase2.serie} /> : <p className="s">En cuanto tengas visitas verás aquí tu tendencia diaria.</p>}
      </section>
      {tier >= 2 ? (
        <>
          <section className="mj-q">
            <h3>¿A qué hora te buscan?</h3>
            {fase2.total > 0
              ? <><p className="s">{fase2.heatmap.mejorCorto ? <>Sobre todo el {fase2.heatmap.mejorTexto}</> : 'Aún son pocas visitas para decir una hora'}</p><MapaHoras hm={fase2.heatmap} /></>
              : <p className="s">Pronto sabrás los días y horas en que más te buscan, para publicar en el mejor momento.</p>}
          </section>
          <section className="mj-q">
            <h3>¿De dónde vienen?</h3>
            {fase2.geo.total > 0
              ? <><p className="s">Últimos 90 días, aproximado y sin datos personales</p>{fase2.geo.filas.map((g) => <Barra key={g.label} nombre={g.label} pct={(g.n / fase2.geo.filas[0].n) * 100} valor={`${g.pct}%`} />)}</>
              : <p className="s">Con más visitas verás de qué ciudades llega tu público para enfocar tu promoción.</p>}
          </section>
        </>
      ) : <Candado plan="Cuāuhtli" onClick={cerrar}>A qué hora te buscan y de qué ciudades llega tu público.</Candado>}
      {tier >= 3 ? (
        <section className="mj-q mj-ancho">
          <h3>Qué los trajo a tu ficha</h3>
          {fase2.atribucion.length > 0
            ? fase2.atribucion.slice(0, 8).map((a) => (
              <Barra key={a.ref} nombre={a.nombre || a.slug || a.ref} pct={((a.vistas + a.contactos) / (fase2.atribucion[0].vistas + fase2.atribucion[0].contactos)) * 100}
                valor={`${plural(a.vistas, 'vista', 'vistas')}${a.contactos ? ` · ${plural(a.contactos, 'contacto', 'contactos')}` : ''}`} />
            ))
            : <p className="s">Cuando una de nuestras historias o eventos te mande visitas, aquí verás exactamente cuántas.</p>}
        </section>
      ) : <Candado plan="Ocēlōtl" onClick={cerrar}>Qué historia o evento te trajo cada visita, y tu reporte en PDF.</Candado>}
    </div>
  )

  const dinero = () => (
    <div className="mj-cuerpo aire">
      {tier < 2 ? <Candado plan="Cuāuhtli" onClick={cerrar}>Cuánto vale lo que te generamos, lo que se quedó en la mesa y tu meta del mes.</Candado> : (
        <>
          {roi?.contactos > 0 && (
            <section className="mj-q mj-ancho">
              <p className="mj-ceja">Lo que te generamos este mes</p>
              <p className="mj-n mj-cifra">~{pesos(roi.ingreso)}</p>
              <p className="s">
                {plural(roi.contactos, 'contacto', 'contactos')}. Si cierras {roi.cierreTexto} con una venta de {pesos(roi.ticket)}, eso es lo que puede entrar.
                {' '}Tu plan cuesta {pesos(roi.precio)}{roi.retorno >= 1 ? <>: <b style={{ color: '#F1D887' }}>{roi.retorno} veces lo que pagas</b>.</> : '.'}
              </p>
              <p className="mj-nota">Estimado con supuestos conservadores de tu giro.</p>
            </section>
          )}
          {oportunidad && (
            <section className="mj-q">
              <p className="mj-ceja">Lo que se quedó en la mesa</p>
              <p className="mj-n mj-cifra">~{pesos(oportunidad.ingreso)}</p>
              <p className="s">{oportunidad.noContacto} de {plural(oportunidad.visitas, 'vista', 'vistas')} no terminaron en mensaje. Si {oportunidad.capturaTexto} lo hiciera y cerraras {oportunidad.cierreTexto}, eso se recupera.</p>
              <p className="mj-nota">Estimado conservador. Casi siempre se recupera con una mejor foto principal.</p>
            </section>
          )}
          {meta && (
            <section className={oportunidad ? 'mj-q' : 'mj-q mj-ancho'}>
              <p className="mj-ceja">Meta del mes</p>
              {meta.meta ? (
                <>
                  <h3>{meta.actual} de {plural(meta.meta, 'contacto', 'contactos')}</h3>
                  <span className="mj-riel alto"><i style={{ width: `${Math.max(2, meta.pct)}%` }} /></span>
                  <p className="s">{meta.pct >= 100 ? '¡Meta cumplida este mes!' : `Te faltan ${Math.max(0, meta.meta - meta.actual)}.`}</p>
                </>
              ) : <><h3>Ponte una meta</h3><p className="s">Mide tu avance cada vez que entres. Para empezar te sugerimos {plural(meta.sugerida, 'contacto', 'contactos')}.</p></>}
              {editMeta ? (
                <div className="mj-fila">
                  <input className="mj-meta" type="number" min="1" inputMode="numeric" aria-label="Meta de contactos del mes" value={metaInput} onChange={(e) => setMetaInput(e.target.value)} />
                  <button type="button" className="mj-btn" onClick={guardarMeta} disabled={savingMeta}>{savingMeta ? 'Guardando…' : 'Guardar'}</button>
                  <button type="button" className="mj-liga" onClick={() => setEditMeta(false)}>Cancelar</button>
                </div>
              ) : (
                <div className="mj-fila">
                  <button type="button" className="mj-btn linea" onClick={() => { setMetaInput(String(meta.meta || meta.sugerida || 10)); setEditMeta(true) }}>{meta.meta ? 'Cambiar meta' : 'Poner mi meta'}</button>
                </div>
              )}
            </section>
          )}
          {!oportunidad && !(roi?.contactos > 0) && (
            <p className="mj-q mj-ancho s">Con 10 o más vistas en el mes, aquí verás en pesos lo que te generamos y lo que se quedó en la mesa.</p>
          )}
        </>
      )}
    </div>
  )

  const publicar = () => (
    <div className="mj-cuerpo aire">
      {redes.length > 0 ? (
        <section className="mj-q mj-ancho">
          <div className="mj-redes">
            {redes.map((k) => <button type="button" key={k} aria-pressed={k === redActiva} onClick={() => setRed(k)}><BrandIcon red={k} /> {RED_META[k]?.label || k}</button>)}
          </div>
          <ul className="mj-lista">
            {recosPorRed[redActiva].map((r) => {
              const c = partirConsejo(r.text)
              return <li key={r.text}><strong>{c.titulo}</strong><span className="s">{c.detalle}</span></li>
            })}
          </ul>
        </section>
      ) : <Candado plan="Cuāuhtli" onClick={cerrar}>Tus 3 mejores consejos por red, elegidos para tu caso.</Candado>}
      <details className="mj-q mj-ancho mj-mas">
        <summary>Lo que Google jamás te dará</summary>
        <ul className="mj-lista">{VS_GOOGLE.map((t) => <li key={t} className="s">{t}</li>)}</ul>
      </details>
    </div>
  )

  return (
    <>
      <EntradaOjo acciones={acciones?.length || 0} franja={franja} onClick={() => { setTab('hoy'); setArriba(false); setOpen(true) }} />

      {open && (
        <>
          {/* Fuera de la capa: dentro de ella `position:fixed` se desplaza con el contenido. */}
          {arriba && <button type="button" className="mj-subir" aria-label="Subir al inicio" onClick={() => capaRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}><Icono de="subir" size={20} /></button>}
          <div className="mj-capa" ref={capaRef} onScroll={(e) => setArriba(e.currentTarget.scrollTop > 500)} onClick={cerrar}>
            <div className="mj" ref={panelRef} role="dialog" aria-modal="true" aria-label="Ojo de Jaguar" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
              <div className="mj-fijo">
                <div className="mj-cab">
                  <div><h2>Ojo de Jaguar</h2><p className="s">{mes} · {negocio}</p></div>
                  {tier >= 3 && <button type="button" className="mj-btn linea" title="Descargar o imprimir el reporte completo" onClick={() => exportarReporte(insights)}><Icono de="bajar" /><span>PDF</span></button>}
                  <button type="button" className="mj-btn linea" title="Tu distinción para Instagram, Facebook, WhatsApp o imprimir" onClick={() => compartirBadge(insights)}><Icono de="compartir" /><span>Mi distinción</span></button>
                  <button type="button" className="mj-x" aria-label="Cerrar" onClick={cerrar}><Icono de="cerrar" size={19} /></button>
                </div>
                <div className="mj-nav" role="tablist" aria-label="Secciones del reporte" onKeyDown={flechas}>
                  {PESTANAS.map(([k, t]) => (
                    <button type="button" key={k} id={`mj-t-${k}`} role="tab" aria-selected={k === tab} aria-controls="mj-panel" tabIndex={k === tab ? 0 : -1} onClick={() => irA(k)}>{t}</button>
                  ))}
                </div>
              </div>
              <div id="mj-panel" role="tabpanel" aria-labelledby={`mj-t-${tab}`}>{{ hoy, clientes, dinero, publicar }[tab]()}</div>
            </div>
          </div>
        </>
      )}
    </>
  )
}

// Diagnóstico del Jaguar: Malinalli ve el primero; Cuāuhtli en adelante, todos.
function Diagnostico({ diagnostico, tier, onPlanes }) {
  const visibles = tier >= 2 ? diagnostico.items : diagnostico.items.slice(0, 1)
  const ocultos = diagnostico.items.length - visibles.length
  return (
    <>
      <section className="mj-q mj-ancho">
        {visibles.length === 0 && (
          <>
            <p className="mj-ceja">Diagnóstico del Jaguar</p>
            <h3>{diagnostico.conDatos ? 'Todo en orden' : 'Aún estoy observando'}</h3>
            <p className="s">{diagnostico.conDatos
              ? 'Ningún canal se te está fugando contra tu categoría. Revisa la semana que entra.'
              : `Llevas ${plural(diagnostico.vistas, 'visita', 'visitas')} en 30 días. Con 10 o más te digo por dónde se te van los clientes y cuánto valen. Comparte tu ficha hoy.`}</p>
          </>
        )}
        {visibles.map((d, i) => (
          <div key={d.red + i} className="mj-dx">
            <p className="mj-ceja">Diagnóstico del Jaguar · {d.tag}</p>
            <h3>{d.titulo.replace(/\.$/, '')}</h3>
            <p className="s">{d.texto}</p>
            <p className="que">{d.accion} <span style={{ color: '#7FD894' }}>{d.impacto}.</span></p>
            {d.post && <PostListo post={d.post} red={d.red} />}
          </div>
        ))}
      </section>
      {ocultos > 0 && <Candado plan="Cuāuhtli" onClick={onPlanes}>El Jaguar encontró {plural(ocultos, 'diagnóstico más', 'diagnósticos más')} en tu negocio.</Candado>}
    </>
  )
}

// ¿Funcionó? Cada consejo se mide contra su punto de partida.
const ESTADO = { mejoro: 'Funcionó', igual: 'Aún sin cambio', bajo: 'Bajó: actúa hoy', midiendo: 'Midiendo', en_curso: 'En curso' }
function Seguimiento({ seguimiento, diagnostico, tier }) {
  const redes = tier >= 2 ? null : new Set((diagnostico?.items || []).slice(0, 1).map((d) => d.red))
  const act = seguimiento.activos.filter((x) => !redes || redes.has(x.red))
  const logros = seguimiento.cerrados.filter((x) => x.estado === 'logrado' && (!redes || redes.has(x.red)))
  if (!act.length && !logros.length) return null
  const r1 = (n) => Math.round(Number(n) * 10) / 10
  return (
    <section className="mj-q mj-ancho">
      <p className="mj-ceja">¿Funcionó?</p>
      <h3>Medimos cada consejo</h3>
      <p className="s">A los 7 días ves si cambió algo contra tu punto de partida.</p>
      {logros.map((x) => <div key={x.id} className="mj-seg logrado"><b>Logrado</b><span>{x.accion} <span className="s">De {r1(x.valor_base)} a {r1(x.valor_final)}.</span></span></div>)}
      {act.map((x) => (
        <div key={x.id} className={`mj-seg ${x.estado}`}>
          <b>{ESTADO[x.estado] || 'Midiendo'}</b>
          <span>
            {x.estado === 'en_curso' && <>{x.accion} <span className="s">Resultado en {plural(x.faltan, 'día', 'días')}.</span></>}
            {x.estado === 'midiendo' && <>{x.accion} <span className="s">Aún son pocas visitas para medir; comparte tu ficha.</span></>}
            {x.estado === 'mejoro' && <>{x.resumen} en {x.dias} días. Sigue así.</>}
            {x.estado === 'igual' && <>{x.resumen}. ¿Ya lo hiciste? <span className="s">{x.accion}</span></>}
            {x.estado === 'bajo' && <>{x.resumen}. Hazlo hoy: {x.accion}</>}
          </span>
        </div>
      ))}
    </section>
  )
}

// Publicación lista: el texto ya escrito con su enlace medido. Copiar o compartir.
function PostListo({ post, red }) {
  const [ok, setOk] = useState(false)
  const copiar = async () => {
    try { await navigator.clipboard.writeText(post); setOk(true); setTimeout(() => setOk(false), 2200) } catch { /* sin portapapeles */ }
  }
  const compartir = async () => {
    if (red === 'whatsapp') { window.open(`https://wa.me/?text=${encodeURIComponent(post)}`, '_blank', 'noopener'); return }
    if (navigator.share) { try { await navigator.share({ text: post }) } catch { /* cancelado */ } } else copiar()
  }
  return (
    <>
      <p className="mj-post">{post}</p>
      <div className="mj-fila">
        <button type="button" className="mj-btn" onClick={copiar}>{ok ? 'Copiado' : red === 'google' ? 'Copiar enlace' : 'Copiar publicación'}</button>
        <button type="button" className="mj-btn linea" onClick={compartir}>{red === 'whatsapp' ? 'Enviar por WhatsApp' : 'Compartir'}</button>
      </div>
      <p className="mj-nota">El enlace va etiquetado: cada visita que traiga se cuenta sola.</p>
    </>
  )
}
