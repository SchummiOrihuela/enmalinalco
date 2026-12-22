'use client'

// 🐆 Ojo de Jaguar — la inteligencia de negocio de En Malinalco.
// "Lo que Google Maps no te puede decir". Concentra, en una capa premium:
//   - Lectura del Consultor: un párrafo que LEE los datos y te habla como asesor.
//   - 3 acciones de la semana (lo que haría tu consultor).
//   - KPIs (salud, tasa, ranking, ROI) y recomendaciones específicas por red.
//   - Fase 2: tendencia, mapa de calor día×hora, origen geográfico y atribución.
//   - Sello vs. Google y exportar el reporte para presumirlo / usarlo en ventas.
// El jaguar (Ocēlōtl) ve en la oscuridad lo que nadie ve: justo lo que Google no da.
import { useState, useEffect, useRef, Fragment } from 'react'
import { createClient } from '@/lib/supabaseBrowser'
import OjoJaguar, { ojoJaguarSVG } from '@/app/components/OjoJaguar'
import { pesos } from '@/lib/insights'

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

// — Iconos premium para exportar (duotono) —
const IconImagen = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
    <rect x="2.5" y="4.5" width="19" height="15" rx="3" fill={ORO} opacity="0.2" />
    <rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="8" cy="9.5" r="1.9" fill={ORO} />
    <path d="M3.5 18l5-5 3.2 3.2L15.5 12l5 5.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const IconDescarga = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
    <path d="M6 2.5h8.5L19 7v13.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" fill={ORO} opacity="0.2" />
    <path d="M6 2.5h8.5L19 7v13.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M14 2.5V7h4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M12 10.5v6M9.5 14l2.5 2.5L14.5 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function Kpi({ label, value, sub, accent = ORO }) {
  return (
    <div style={{
      flex: '1 1 180px', minWidth: 0, padding: '16px 18px', borderRadius: '16px',
      background: 'linear-gradient(135deg, rgba(220,178,74,0.12), rgba(16,28,18,0.5))',
      border: '1px solid rgba(220,178,74,0.22)', borderLeft: `4px solid ${accent}`, color: '#F6F0E0',
    }}>
      <div style={{ fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, color: 'rgba(246,240,224,0.62)' }}>{label}</div>
      <div style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: '27px', fontWeight: 600, marginTop: '4px' }}>{value}</div>
      {sub && <div style={{ fontSize: '12px', opacity: 0.82, lineHeight: 1.4, marginTop: '4px' }}>{sub}</div>}
    </div>
  )
}

const H2 = ({ children }) => (
  <h3 style={{ margin: '26px 0 12px', fontSize: '12.5px', letterSpacing: '0.1em', textTransform: 'uppercase', color: ORO, fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
    <span style={{ width: '20px', height: '1px', background: ORO, opacity: 0.6 }} />{children}
  </h3>
)

// Fecha corta y elegante en español: "Jue 20 nov". El día viene como YYYY-MM-DD.
function diaCorto(iso) {
  const d = new Date(`${iso}T12:00:00Z`)
  const t = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d)
  return t.replace(/\./g, '').replace(',', '').replace(/ de /g, ' ').replace(/^./, (c) => c.toUpperCase())
}

function Tendencia({ serie }) {
  const max = Math.max(1, ...serie.map((d) => d.vistas))
  // Los 3 días de mayor demanda llevan su nombre: ahí se ve qué pasó (un post, un puente, una historia).
  const pico = new Set([...serie.map((d, i) => ({ i, v: d.vistas }))].filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.i))
  const top = [...pico].sort((a, b) => serie[b].vistas - serie[a].vistas)[0]
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '104px', paddingTop: '30px' }}>
        {serie.map((d, i) => {
          const es = pico.has(i)
          return (
            <div key={i} title={`${diaCorto(d.dia)}: ${d.vistas} vistas, ${d.contactos} contactos`}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', position: 'relative' }}>
              {es && (
                <div style={{
                  position: 'absolute', bottom: `calc(${(d.vistas / max) * 100}% + 6px)`, left: '50%', transform: 'translateX(-50%)',
                  whiteSpace: 'nowrap', textAlign: 'center', lineHeight: 1.15, pointerEvents: 'none',
                }}>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, color: i === top ? '#F0D77A' : '#E6D08A' }}>{diaCorto(d.dia)}</div>
                  <div style={{ fontSize: '10px', color: 'rgba(246,240,224,0.65)' }}>{d.vistas} {d.vistas === 1 ? 'vista' : 'vistas'}</div>
                </div>
              )}
              <div style={{
                height: `${(d.vistas / max) * 100}%`, borderRadius: '3px 3px 0 0', minHeight: d.vistas ? '2px' : 0,
                background: es ? 'linear-gradient(180deg,#F0D77A,#B98A16)' : 'linear-gradient(180deg,#E7C86A,#3A6B47)',
                boxShadow: i === top ? '0 0 14px rgba(240,215,122,0.45)' : 'none',
                opacity: es || !pico.size ? 1 : 0.8,
              }} />
              {d.contactos > 0 && <div style={{ height: '3px', background: ORO, marginTop: '1px' }} />}
            </div>
          )
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', opacity: 0.55, marginTop: '5px' }}>
        <span>{diaCorto(serie[0].dia)}</span><span>Hoy</span>
      </div>
      <div style={{ fontSize: '11px', opacity: 0.6, marginTop: '4px' }}>Últimos 30 días · en dorado, tus días de mayor demanda · línea oro = contactos</div>
    </div>
  )
}

function Heatmap({ hm }) {
  const color = (n) => {
    if (!n) return 'rgba(246,240,224,0.06)'
    const t = n / hm.max
    const r = Math.round(90 + t * 130), g = Math.round(120 + t * 60), b = Math.round(60 - t * 20)
    return `rgb(${r},${g},${b})`
  }
  return (
    <div>
      {hm.mejorTexto && (
        <p style={{ margin: '0 0 10px', fontSize: '13.5px', color: '#F6F0E0' }}>
          🔥 Tu mejor franja: <strong>{hm.mejorTexto}</strong>. Publica tus promos y ten personal de más ahí.
        </p>
      )}
      <div style={{ overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '34px repeat(24, 1fr)', gap: '2px', minWidth: '520px' }}>
          <div />
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} style={{ fontSize: '8px', textAlign: 'center', opacity: 0.5, color: '#F6F0E0' }}>{h % 6 === 0 ? h : ''}</div>
          ))}
          {hm.grid.map((fila, d) => (
            <Fragment key={`row-${d}`}>
              <div style={{ fontSize: '10px', color: '#F6F0E0', opacity: 0.7, display: 'flex', alignItems: 'center' }}>{hm.dias[d]}</div>
              {fila.map((n, h) => (
                <div key={`${d}-${h}`} title={`${hm.dias[d]} ${h}:00 — ${n}`} style={{ aspectRatio: '1', borderRadius: '2px', background: color(n) }} />
              ))}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}

const Vacio = ({ children }) => (
  <p style={{ margin: 0, fontSize: '13px', color: 'rgba(246,240,224,0.6)', lineHeight: 1.5 }}>{children}</p>
)

// Comparativo: qué das tú que Google Maps no.
const VS_GOOGLE = [
  'Une Instagram, Facebook y WhatsApp en un solo tablero',
  'Te compara contra tu categoría en Malinalco, no contra todo México',
  'Te dice qué historia o evento te trajo cada cliente',
  'Lee tus datos con IA y te dice qué hacer esta semana',
  'Te da recomendaciones accionables, no solo números',
]

// Exporta el reporte COMPLETO a una ventana imprimible (PDF). Premium y sólido:
// consultor, alertas, acciones, KPIs, ROI, oportunidad, meta, recomendaciones por
// red y Fase 2 (mejor franja, geo y atribución). Nada se queda fuera.
function exportarReporte({ negocio, tier, diagnostico, lectura, acciones, avisos, salud, tasa, ranking, roi, oportunidad, meta, recosPorRed, mom, fase2 }) {
  const fecha = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
  const planName = tier === 3 ? 'Ocēlōtl' : tier === 2 ? 'Cuāuhtli' : 'Malinalli'
  const escD = (t) => String(t ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))
  const diagItems = diagnostico ? (tier >= 2 ? diagnostico.items : diagnostico.items.slice(0, 1)) : []
  const sec = (t) => `<h3 style="break-after:avoid;page-break-after:avoid;display:flex;align-items:center;gap:10px;color:#9A7413;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.14em;margin:26px 0 12px"><span style="width:22px;height:2px;background:linear-gradient(90deg,#E7C86A,#B98A16);border-radius:2px"></span>${t}<span style="flex:1;height:1px;background:#E4D7B4"></span></h3>`
  // Sección: título + contenido juntos (nunca un título huérfano al pie de hoja).
  // Las largas (diagnóstico, recomendaciones, atribución) sí pueden partirse, pero
  // entre tarjetas, nunca a la mitad de una.
  const blk = (t, c, largo = false) => c ? `<section class="${largo ? 'largo' : 'junto'}">${sec(t)}${c}</section>` : ''
  const diagHtml = diagItems.length ? blk('Diagnóstico del Jaguar · lo que Google jamás te dirá', diagItems.map((d) => `<div class="item" style="border:1px solid #E4D7B4;border-left:4px solid #B98A16;border-radius:12px;padding:12px 14px;margin-bottom:8px;font-size:14px;line-height:1.5;color:#223"><span style="display:inline-block;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7A5A10;background:#F3E9CC;border-radius:6px;padding:2px 8px;margin-bottom:4px">${escD(d.tag)}</span><br><strong>${escD(d.titulo)}</strong> ${escD(d.texto)}<div style="margin-top:4px;color:#2E5A3A;font-weight:600">→ ${escD(d.accion)}</div><div style="margin-top:6px"><span style="display:inline-block;font-size:11.5px;font-weight:800;color:#1C3B28;background:#D8EEDD;border-radius:999px;padding:2px 10px">${escD(d.impacto)}</span></div></div>`).join(''), true) : ''
  const kpi = (l, v, c = '#1C3B28') => `<div style="flex:1 1 0;min-width:0;border:1px solid #E4D7B4;border-left:4px solid #B98A16;border-radius:12px;padding:12px 14px;background:#FBF7EA"><div style="font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#8A7A4F;font-weight:700">${l}</div><div style="font-family:Georgia,serif;font-size:24px;color:${c};font-weight:700;margin-top:2px">${v}</div></div>`
  const vp = mom && mom.vistas.pct !== null ? mom.vistas.pct : null
  const kpis = [
    salud ? kpi('Salud de ficha', `${salud.score}/100`, salud.score >= 85 ? '#2E7D4F' : salud.score >= 60 ? '#B98A16' : '#BF5028') : '',
    tasa && tasa.pct !== null ? kpi('Tasa de contacto', `${tasa.pct}%`) : '',
    ranking ? kpi('Lugar en categoría', `#${ranking.pos} de ${ranking.n}`) : '',
    vp !== null ? kpi('Vistas vs mes pasado', `${vp > 0 ? '▲' : vp < 0 ? '▼' : ''} ${Math.abs(vp)}%`, vp > 0 ? '#2E7D4F' : vp < 0 ? '#BF5028' : '#1C3B28') : '',
  ].join('')
  const avisosHtml = (avisos && avisos.length)
    ? blk('Atiende esto ya', avisos.map((a) => `<div class="item" style="background:${a.tono === 'alta' ? '#FBEAE0' : '#FBF4DD'};border:1px solid ${a.tono === 'alta' ? '#E8C3AE' : '#E4D7B4'};border-radius:10px;padding:10px 14px;margin:0 0 7px;font-size:13.5px;color:#2A2016">${a.icon} ${a.text}</div>`).join(''))
    : ''
  const accs = (acciones || []).map((a) => `<li style="margin:0 0 8px;font-size:14px;color:#2A2016;line-height:1.5">${a.icon} ${a.text}</li>`).join('')
  const roiHtml = roi && roi.contactos > 0
    ? blk('Tu mensualidad, en perspectiva',
      `<div style="background:#FBF4DD;border:1px solid #E4D7B4;border-left:4px solid #B98A16;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.6;color:#2A2016">Este mes generaste <strong>${roi.contactos} contacto(s)</strong>. Si cierras <strong>${roi.cierreTexto}</strong> con un ticket de <strong>${pesos(roi.ticket)}</strong>, son <strong>~${pesos(roi.ingreso)} potenciales</strong>. Tu plan cuesta <strong>${pesos(roi.precio)}</strong>${roi.retorno >= 1 ? ` → <strong>${roi.retorno}× de retorno.</strong>` : '.'}</div>`)
    : ''
  const oportHtml = oportunidad
    ? blk('Lo que se quedó en la mesa',
      `<div style="background:#FBEAE0;border:1px solid #E8C3AE;border-left:4px solid #BF5028;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.6;color:#2A2016">Este mes <strong>${oportunidad.visitas}</strong> personas te vieron y <strong>${oportunidad.noContacto}</strong> no te escribieron. Si solo <strong>${oportunidad.capturaTexto}</strong> lo hubiera hecho y cerraras <strong>${oportunidad.cierreTexto}</strong>, son <strong>~${pesos(oportunidad.ingreso)}</strong> que se fueron con alguien más. Se recupera con mejor foto principal y precios visibles.</div>`)
    : ''
  const metaHtml = meta && meta.meta
    ? blk('Meta del mes',
      `<div style="font-size:14px;color:#2A2016">Llevas <strong>${meta.actual}</strong> de <strong>${meta.meta}</strong> contactos (<strong>${meta.pct}%</strong>).<div style="height:12px;border-radius:9999px;background:#EDE4CE;margin-top:8px;overflow:hidden"><div style="height:100%;width:${Math.max(meta.pct, 3)}%;background:linear-gradient(90deg,#F0D77A,#B98A16)"></div></div></div>`)
    : ''
  const redLabels = { instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', ficha: 'Tu ficha', contenido: 'Contenido' }
  let recosHtml = ''
  if (recosPorRed && Object.keys(recosPorRed).some((k) => recosPorRed[k]?.length)) {
    let rr = ''
    for (const red of Object.keys(recosPorRed)) {
      const items = (recosPorRed[red] || []).slice(0, 2)
      if (!items.length) continue
      rr += `<div class="item" style="margin:0 0 10px;padding:12px 14px;border:1px solid #E4D7B4;border-radius:12px;background:#FFFDF6"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#8A7A4F;font-weight:700;margin-bottom:4px">${redLabels[red] || red}</div>` +
        items.map((r) => `<div style="font-size:13.5px;color:#2A2016;line-height:1.5;margin:0 0 4px">${r.icon} ${r.text}</div>`).join('') + `</div>`
    }
    recosHtml = blk('Recomendaciones por red', rr, true)
  }
  let fase2Html = ''
  if (fase2) {
    if (fase2.heatmap && fase2.heatmap.mejorTexto) fase2Html += blk('¿A qué hora te buscan?', `<div style="font-size:14px;color:#2A2016;background:#FFFDF6;border:1px solid #E4D7B4;border-radius:12px;padding:12px 14px">🔥 Tu mejor franja: <strong>${fase2.heatmap.mejorTexto}</strong>. Publica tus promos y ten personal de más ahí.</div>`)
    if (fase2.geo && fase2.geo.total > 0) fase2Html += blk('¿De dónde vienen?', fase2.geo.filas.map((g) => `<div style="display:flex;align-items:center;gap:10px;font-size:13px;color:#2A2016;margin:5px 0"><span style="width:190px">${escD(g.label)}</span><span style="flex:1;height:8px;border-radius:99px;background:#EDE4CE;overflow:hidden"><span style="display:block;height:100%;width:${Math.max(g.pct, 3)}%;background:linear-gradient(90deg,#F0D77A,#3A6B47)"></span></span><strong style="width:40px;text-align:right">${g.pct}%</strong></div>`).join(''))
    if (fase2.atribucion && fase2.atribucion.length) fase2Html += blk('De dónde llegan tus clientes', fase2.atribucion.slice(0, 8).map((a) => `<div class="item" style="display:flex;justify-content:space-between;gap:10px;font-size:13px;color:#2A2016;padding:7px 0;border-bottom:1px solid #EFE6CC"><span>${a.icono || '🔗'} <strong>${escD(a.nombre || a.slug || a.ref)}</strong></span><span style="white-space:nowrap;opacity:.8">${a.vistas} vistas · ${a.contactos} contactos</span></div>`).join(''))
  }
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Ojo de Jaguar — ${negocio || 'Mi negocio'}</title>
  <style>
    @page{size:letter;margin:0;background:#F6F0E0}
    html,body{background:#F6F0E0}
    .cuerpo{-webkit-box-decoration-break:clone;box-decoration-break:clone;padding-top:14mm!important;padding-bottom:14mm!important}
    body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    section.junto,.item,li{break-inside:avoid;page-break-inside:avoid}
    h3{break-after:avoid;page-break-after:avoid}
    p{orphans:3;widows:3}
  </style></head>
  <body style="margin:0;background:#F6F0E0;font-family:Arial,Helvetica,sans-serif;color:#2A2016">
    <div style="background:radial-gradient(520px 200px at 88% -10%,rgba(220,178,74,.32),transparent 70%),linear-gradient(160deg,#203A26 0%,#10190F 100%);padding:30px 0 26px;border-bottom:4px solid #DCB24A">
      <div style="max-width:720px;margin:0 auto;padding:0 28px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="display:flex;align-items:center;gap:8px;color:#E7C86A;font-size:11.5px;font-weight:800;letter-spacing:.16em;text-transform:uppercase">${ojoJaguarSVG(22, 'rep')} Ojo de Jaguar · En Malinalco</div>
          <div style="font-size:11px;font-weight:800;color:#1F1A12;background:linear-gradient(180deg,#F0D77A,#DCB24A);border-radius:9999px;padding:4px 12px">Plan ${planName}</div>
        </div>
        <h1 style="font-family:Georgia,serif;font-size:32px;font-weight:700;color:#F6F0E0;margin:14px 0 4px">${escD(negocio || 'Mi negocio')}</h1>
        <div style="color:rgba(246,240,224,.75);font-size:13px">Reporte de inteligencia · ${fecha}</div>
        <div style="color:#E7C86A;font-size:13px;font-style:italic;margin-top:4px">Lo que Google jamás te dirá</div>
      </div>
    </div>
    <div class="cuerpo" style="max-width:720px;margin:0 auto;padding:8px 28px 10px">
      ${avisosHtml}
      ${lectura ? blk('La lectura de tu consultor', `<div style="background:#EAF4EC;border:1px solid #CFE3D4;border-left:4px solid #3A6B47;border-radius:12px;padding:16px 18px;font-size:15px;line-height:1.6;color:#223">${lectura}<div style="margin-top:8px;font-size:12px;color:#6B6052;font-style:italic">— Tu consultor En Malinalco</div></div>`) : ''}
      ${diagHtml}
      ${blk('Tus acciones de la semana', accs ? `<ol style="padding-left:18px;margin:0">${accs}</ol>` : '')}
      ${blk('Tus números', kpis ? `<div style="display:flex;gap:10px">${kpis}</div>` : '')}
      ${roiHtml}
      ${oportHtml}
      ${metaHtml}
      ${recosHtml}
      ${fase2Html}
      <p style="margin:34px 0 0;text-align:center;color:#CFC4AC;font-size:9.5px;letter-spacing:.04em;line-height:1.6">Ingresos estimados con supuestos conservadores · geografía aproximada, sin datos personales<br><span style="letter-spacing:.18em;text-transform:uppercase;color:#C9B98F">En Malinalco</span></p>
    </div>
    <script>window.onload=function(){setTimeout(function(){window.print()},350)}</script>
  </body></html>`
  const w = window.open('', '_blank')
  if (!w) { alert('Permite las ventanas emergentes para descargar tu reporte.'); return }
  w.document.open(); w.document.write(html); w.document.close()
}

// Rango élite del badge: nunca mostramos "#7". O estás en una banda que se siente
// de élite, o mostramos pertenencia (nunca el número que duele). El ranking existe
// desde Cuāuhtli; Malinalli luce "Recomendado / verificado".
function rangoBadge({ ranking, salud, categoria }) {
  const cat = categoria || 'tu categoría'
  if (ranking && ranking.n >= 2) {
    const { pos, n } = ranking
    if (pos === 1) return { tag: `N.º 1 en ${cat}`, sub: 'El referente de Malinalco' }
    if (pos <= 3 && n >= 4) return { tag: `Top 3 en ${cat}`, sub: 'Entre los favoritos del pueblo' }
    if (pos <= 5 && n >= 6) return { tag: `Top 5 en ${cat}`, sub: 'De los mejores de Malinalco' }
    if (pos <= 10 && n >= 12) return { tag: `Top 10 en ${cat}`, sub: 'Entre los mejores de Malinalco' }
    if (n >= 8 && pos <= Math.ceil(n * 0.25)) return { tag: `Entre los mejores en ${cat}`, sub: 'Recomendado en el Pueblo Mágico' }
  }
  if (salud && salud.score >= 85) return { tag: 'Recomendado en Malinalco', sub: 'Negocio verificado del Pueblo Mágico' }
  return { tag: 'Recomendado en Malinalco', sub: 'Parte del directorio del Pueblo Mágico' }
}

// Dibuja el badge/sello (sublime, alta resolución) en el contexto, en coords
// lógicas W×H. Diseño de medallón: obsidiana + oro, el Ojo de Jaguar y serif.
function dibujarBadge(x, insights, W, H) {
  const { negocio, tasa } = insights
  const r = rangoBadge(insights)
  // Fondo obsidiana + halos arriba Y abajo (balance de composición).
  const g = x.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#203A26'); g.addColorStop(1, '#0E1A11')
  x.fillStyle = g; x.fillRect(0, 0, W, H)
  const haloT = x.createRadialGradient(W / 2, 150, 60, W / 2, 150, 760)
  haloT.addColorStop(0, 'rgba(220,178,74,0.28)'); haloT.addColorStop(1, 'rgba(220,178,74,0)')
  x.fillStyle = haloT; x.fillRect(0, 0, W, H)
  const haloB = x.createRadialGradient(W / 2, H - 150, 40, W / 2, H - 150, 640)
  haloB.addColorStop(0, 'rgba(220,178,74,0.16)'); haloB.addColorStop(1, 'rgba(220,178,74,0)')
  x.fillStyle = haloB; x.fillRect(0, 0, W, H)
  // Doble marco oro (sello).
  x.strokeStyle = 'rgba(220,178,74,0.55)'; x.lineWidth = 2.5; roundRect(x, 42, 42, W - 84, H - 84, 40); x.stroke()
  x.strokeStyle = 'rgba(220,178,74,0.20)'; x.lineWidth = 1; roundRect(x, 54, 54, W - 108, H - 108, 34); x.stroke()
  // Acentos de esquina (toque de diploma).
  const tick = (cx, cy, sx, sy) => {
    x.strokeStyle = 'rgba(220,178,74,0.6)'; x.lineWidth = 2
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 26 * sx, cy); x.moveTo(cx, cy); x.lineTo(cx, cy + 26 * sy); x.stroke()
    x.fillStyle = 'rgba(220,178,74,0.85)'; x.beginPath(); x.arc(cx, cy, 3, 0, Math.PI * 2); x.fill()
  }
  tick(86, 86, 1, 1); tick(W - 86, 86, -1, 1); tick(86, H - 86, 1, -1); tick(W - 86, H - 86, -1, -1)

  x.textAlign = 'center'; x.textBaseline = 'top'
  dibujarOjo(x, W / 2, 128, 52)
  x.fillStyle = '#DCB24A'; x.font = '700 24px Georgia, serif'
  x.fillText('OJO DE JAGUAR · EN MALINALCO', W / 2, 252)
  x.fillStyle = 'rgba(220,178,74,0.9)'; x.font = '700 20px Georgia, serif'
  x.fillText('·  D I S T I N C I Ó N  ·', W / 2, 312)

  // Bloque del logro, centrado verticalmente entre el encabezado y el fleurón.
  const fBand = '700 62px Georgia, serif', fSub = 'italic 30px Georgia, serif', fName = '600 46px Georgia, serif'
  const countLines = (text, font, maxW) => {
    x.font = font
    const words = String(text).split(' '); let line = '', n = 0
    for (const w of words) { const t = line + w + ' '; if (x.measureText(t).width > maxW && line) { n++; line = w + ' ' } else line = t }
    return n + (line ? 1 : 0)
  }
  const bl = countLines(r.tag, fBand, 860)
  const sl = countLines(r.sub, fSub, 820)
  const nl = countLines(negocio || 'Mi negocio', fName, 900)
  const hasProof = !!(tasa && (tasa.vistas || 0) >= 30)
  const total = bl * 72 + 10 + sl * 40 + 64 + nl * 56 + (hasProof ? 52 : 0)
  let y = Math.max(380, 725 - total / 2)

  // Banda (el logro).
  x.fillStyle = '#F6EED3'; x.font = fBand
  y = wrapText(x, r.tag, W / 2, y, 860, 72)
  // Subtítulo.
  x.fillStyle = 'rgba(246,240,224,0.82)'; x.font = fSub
  y = wrapText(x, r.sub, W / 2, y + 10, 820, 40)
  // Divisor.
  x.strokeStyle = 'rgba(220,178,74,0.4)'; x.lineWidth = 2
  x.beginPath(); x.moveTo(W / 2 - 110, y + 34); x.lineTo(W / 2 + 110, y + 34); x.stroke()
  // Nombre del negocio.
  x.fillStyle = '#FFFFFF'; x.font = fName
  y = wrapText(x, negocio || 'Mi negocio', W / 2, y + 64, 900, 56)
  // Línea de prueba (opcional, discreta).
  if (hasProof) {
    x.fillStyle = 'rgba(246,240,224,0.6)'; x.font = '26px Arial, sans-serif'
    x.fillText(`Visto por ${tasa.vistas.toLocaleString('es-MX')} personas en enmalinalco.com`, W / 2, y + 18)
  }

  // Fleurón de oro: puente elegante hacia el pie (llena el espacio inferior).
  const fy = H - 234
  x.strokeStyle = 'rgba(220,178,74,0.45)'; x.lineWidth = 2
  x.beginPath(); x.moveTo(W / 2 - 150, fy); x.lineTo(W / 2 - 26, fy); x.moveTo(W / 2 + 26, fy); x.lineTo(W / 2 + 150, fy); x.stroke()
  x.save(); x.translate(W / 2, fy); x.rotate(Math.PI / 4); x.fillStyle = '#DCB24A'; x.fillRect(-7, -7, 14, 14); x.restore()

  // Pie de marca.
  x.fillStyle = '#8FD3A0'; x.font = '700 36px Georgia, serif'
  x.fillText('enmalinalco.com', W / 2, H - 150)
  x.fillStyle = 'rgba(246,240,224,0.5)'; x.font = '24px Arial, sans-serif'
  x.fillText('El directorio del Pueblo Mágico', W / 2, H - 102)
}

// Genera el badge en alta resolución (4:5 @2×) y lo comparte: en celular abre el
// menú nativo (Instagram/Facebook/WhatsApp); en escritorio lo descarga como PNG.
function compartirBadge(insights) {
  const S = 2, W = 1080, H = 1350
  const cv = document.createElement('canvas')
  cv.width = W * S; cv.height = H * S
  const x = cv.getContext('2d')
  x.scale(S, S)
  dibujarBadge(x, insights, W, H)
  const nombre = `distincion-${(insights.negocio || 'negocio').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-malinalco.png`
  const descargar = (blob) => {
    const a = document.createElement('a')
    a.download = nombre; a.href = URL.createObjectURL(blob); a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1500)
  }
  cv.toBlob(async (blob) => {
    if (!blob) return
    const file = new File([blob], nombre, { type: 'image/png' })
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Mi distinción en Malinalco',
          text: 'Encuéntranos en enmalinalco.com — el directorio del Pueblo Mágico 🐆',
        })
        return
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return // el usuario canceló
    }
    descargar(blob)
  }, 'image/png')
}
function roundRect(x, px, py, w, h, r) {
  x.beginPath(); x.moveTo(px + r, py)
  x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r)
  x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath()
}
// Dibuja el Ojo de Jaguar en canvas (para la imagen compartible).
function dibujarOjo(x, cx, cy, r) {
  const aw = r * 2.7, ah = r * 2.05
  x.save()
  // Almendra (párpados)
  x.beginPath()
  x.moveTo(cx - aw / 2, cy)
  x.quadraticCurveTo(cx, cy - ah / 2, cx + aw / 2, cy)
  x.quadraticCurveTo(cx, cy + ah / 2, cx - aw / 2, cy)
  x.closePath()
  x.fillStyle = '#08120B'; x.fill()
  x.lineWidth = Math.max(2, r * 0.13); x.strokeStyle = '#DCB24A'; x.stroke()
  // Iris encendido
  const ig = x.createRadialGradient(cx, cy - r * 0.12, r * 0.2, cx, cy, r)
  ig.addColorStop(0, '#FFF3C0'); ig.addColorStop(0.4, '#F0D77A'); ig.addColorStop(0.85, '#C79A32'); ig.addColorStop(1, '#6E4A0E')
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = ig; x.fill()
  // Fibras del iris
  x.save(); x.beginPath(); x.arc(cx, cy, r * 0.94, 0, Math.PI * 2); x.clip()
  x.strokeStyle = 'rgba(110,74,14,0.7)'; x.lineWidth = Math.max(1, r * 0.04)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke()
  }
  x.restore()
  // Aro brillante
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.lineWidth = r * 0.07; x.strokeStyle = 'rgba(255,243,192,0.8)'; x.stroke()
  // Pupila vertical
  x.beginPath(); x.ellipse(cx, cy, r * 0.25, r * 0.9, 0, 0, Math.PI * 2); x.fillStyle = '#06100A'; x.fill()
  // Destello
  x.beginPath(); x.arc(cx - r * 0.26, cy - r * 0.46, r * 0.15, 0, Math.PI * 2); x.fillStyle = '#FFFBEF'; x.fill()
  x.restore()
}
function wrapText(x, text, px, py, maxW, lh) {
  const words = String(text).split(' '); let line = '', yy = py
  for (const w of words) {
    const test = line + w + ' '
    if (x.measureText(test).width > maxW && line) { x.fillText(line.trim(), px, yy); line = w + ' '; yy += lh }
    else line = test
  }
  x.fillText(line.trim(), px, yy)
  return yy + lh
}

export default function InsightsDrawer({ insights }) {
  const [open, setOpen] = useState(false)
  const [red, setRed] = useState(null)
  const [arriba, setArriba] = useState(false)
  const overlayRef = useRef(null)
  const { tier, diagnostico, seguimiento, salud, tasa, ranking, roi, oportunidad, recosPorRed, fase2, lectura, acciones, avisos, mom, negocio, negocioId } = insights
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
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open])

  const redes = recosPorRed ? Object.keys(recosPorRed).filter((k) => recosPorRed[k]?.length) : []
  const redActiva = red && redes.includes(red) ? red : redes[0]

  // Salud: enfoca el mensaje en aprovechar el plan que ya pagas.
  const saludSub = salud
    ? (salud.nFotos < salud.maxFotos
        ? `Te falta subir ${salud.maxFotos - salud.nFotos} fotos: usas ${salud.nFotos} de las ${salud.maxFotos} de tu plan. Maximiza lo que ya pagas.`
        : (salud.faltantes.length ? `Te falta: ${salud.faltantes.slice(0, 2).join(', ')}` : '¡Ficha completa!'))
    : null

  // Tasa: dolor + remedio con proyección honesta (al mismo ritmo de conversión).
  const tasaSub = (() => {
    if (!tasa || tasa.pct === null) return null
    const conv = tasa.vistas > 0 ? tasa.contactos / tasa.vistas : 0
    const extra = 150
    const nuevos = Math.max(1, Math.round(extra * conv))
    return `${tasa.contactos} contactos de ${tasa.vistas} vistas. Si sumas ~${extra} visitas más, al mismo ritmo serían ~${nuevos} contactos nuevos: súbele a redes.`
  })()

  // Vistas vs. mes pasado + a qué se debe.
  const vPct = mom && mom.vistas.pct !== null ? mom.vistas.pct : null
  const vistasRazon = vPct === null ? null
    : vPct > 0 ? 'Subió: tus posts y nuestras historias te trajeron gente nueva.'
    : vPct < 0 ? 'Bajó: súbele a redes esta semana (un reel, un post) para recuperar.'
    : 'Estable respecto al mes pasado.'

  return (
    <>
      {/* Animaciones premium: latido del botón y glow de la lectura */}
      <style>{`
        @keyframes ojoLatido {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220,178,74,0.0), 0 6px 22px rgba(0,0,0,0.22); transform: scale(1); }
          50%      { box-shadow: 0 0 26px 3px rgba(220,178,74,0.5), 0 6px 22px rgba(0,0,0,0.22); transform: scale(1.012); }
        }
        @keyframes ojoChip { 0%,100% { opacity: .65 } 50% { opacity: 1 } }
        @keyframes ojoGlow {
          0%, 100% { border-color: rgba(124,182,137,0.28); box-shadow: 0 0 0 0 rgba(143,211,160,0); }
          50%      { border-color: rgba(143,211,160,0.65); box-shadow: 0 0 20px -2px rgba(143,211,160,0.35); }
        }
        .ojo-btn:hover { filter: brightness(1.1); animation-play-state: paused; transform: scale(1.025); }
        @keyframes ventajaShine { 0% { background-position: -140% 0; } 100% { background-position: 240% 0; } }
        @keyframes ventajaGlow {
          0%, 100% { box-shadow: 0 14px 44px rgba(0,0,0,0.35), 0 0 0 0 rgba(220,178,74,0); }
          50%      { box-shadow: 0 14px 44px rgba(0,0,0,0.35), 0 0 34px -4px rgba(220,178,74,0.45); }
        }
        .ventaja-card { animation: ventajaGlow 3.4s ease-in-out infinite; }
        .ventaja-top { background: linear-gradient(90deg, transparent, #E7C86A, #DCB24A, #E7C86A, transparent); background-size: 220% 100%; animation: ventajaShine 3.2s linear infinite; }
        .ventaja-title {
          background: linear-gradient(92deg, #F6EBC7 0%, #E7C86A 45%, #DCB24A 70%, #F6EBC7 100%);
          -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent;
        }
      `}</style>

      {/* Botón de acceso premium — palpita e invita con el gancho de IA */}
      <button onClick={() => setOpen(true)} className="ojo-btn" style={{
        marginTop: '14px', width: '100%', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap',
        padding: '17px 18px', borderRadius: '16px', border: '1px solid rgba(220,178,74,0.6)',
        background: 'linear-gradient(135deg, rgba(220,178,74,0.26), rgba(16,28,18,0.6))',
        color: '#F6F0E0', fontSize: '16px', fontWeight: 800, fontFamily: 'inherit',
        letterSpacing: '0.01em', animation: 'ojoLatido 2.2s ease-in-out infinite',
      }}>
        <OjoJaguar size={30} style={{ filter: 'drop-shadow(0 2px 6px rgba(220,178,74,0.4))' }} />
        <span>Ojo de Jaguar</span>
        <span style={{
          fontSize: '11px', fontWeight: 800, letterSpacing: '0.08em', color: '#25201A',
          background: 'linear-gradient(180deg,#E7C86A,#DCB24A)', padding: '3px 9px', borderRadius: '9999px',
          animation: 'ojoChip 1.8s ease-in-out infinite',
        }}>✨ IA + DATOS</span>
        <span style={{ width: '100%', textAlign: 'center', fontSize: '12.5px', fontWeight: 500, opacity: 0.82 }}>
          Google cuenta. Nosotros entendemos. Tú vendes.
        </span>
      </button>

      {open && (
        <>
          {/* Cerrar flotante — siempre accesible al hacer scroll en móvil */}
        <button onClick={() => setOpen(false)} aria-label="Cerrar" style={{
          position: 'fixed', top: '14px', right: '14px', zIndex: 1002, width: '42px', height: '42px', borderRadius: '50%',
          cursor: 'pointer', border: '1px solid rgba(246,240,224,0.3)', background: 'rgba(8,16,10,0.72)',
          backdropFilter: 'blur(6px)', color: '#F6F0E0', fontSize: '19px', lineHeight: 1,
          boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
        }}>✕</button>
        {/* Subir al inicio del resumen — aparece al bajar */}
        <button type="button" aria-label="Subir al inicio del resumen"
          onClick={(e) => { e.stopPropagation(); overlayRef.current?.scrollTo({ top: 0, behavior: 'smooth' }) }}
          style={{
            position: 'fixed', right: '18px', bottom: '22px', zIndex: 1002, width: '50px', height: '50px', borderRadius: '50%',
            cursor: 'pointer', border: '1px solid rgba(220,178,74,0.7)', color: '#F0D77A',
            background: 'radial-gradient(circle at 50% 35%, rgba(240,215,122,0.22), rgba(8,16,10,0.88) 70%)',
            backdropFilter: 'blur(6px)', boxShadow: '0 0 0 4px rgba(220,178,74,0.10), 0 10px 26px rgba(0,0,0,0.5)',
            display: 'grid', placeItems: 'center',
            opacity: arriba ? 1 : 0, transform: arriba ? 'translateY(0)' : 'translateY(12px)',
            pointerEvents: arriba ? 'auto' : 'none', transition: 'opacity .25s ease, transform .25s ease',
          }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6" /></svg>
        </button>
        <div ref={overlayRef} onScroll={(e) => setArriba(e.currentTarget.scrollTop > 500)} onClick={() => setOpen(false)} style={{
          position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(6,12,8,0.72)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          padding: '4vh 16px', overflowY: 'auto',
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{
            width: '100%', maxWidth: '940px', borderRadius: '22px',
            background: 'linear-gradient(180deg,#1E3322,#121E14)',
            border: '1px solid rgba(220,178,74,0.28)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
            color: '#F6F0E0', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
          }}>
            {/* HERO — no sticky: en móvil ocupa menos y se va al hacer scroll */}
            <div style={{
              borderRadius: '22px 22px 0 0',
              padding: 'clamp(16px, 4.5vw, 20px) clamp(16px, 4.5vw, 22px)', borderBottom: '1px solid rgba(220,178,74,0.2)',
              background: 'radial-gradient(600px 180px at 10% -40%, rgba(220,178,74,0.22), transparent 70%), linear-gradient(180deg,#17301E,#1E3322)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(11px, 3vw, 14px)', minWidth: 0 }}>
                <OjoJaguar size={46} style={{ filter: 'drop-shadow(0 3px 8px rgba(220,178,74,0.45))', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: 'clamp(20px, 5.5vw, 23px)', fontWeight: 600, letterSpacing: '-0.01em' }}>Ojo de Jaguar</div>
                  <div style={{ fontSize: '11.5px', color: ORO, fontWeight: 700, letterSpacing: '0.04em' }}>Lo que Google, ni en sueños te daría</div>
                  {negocio && <div style={{ fontSize: '12px', opacity: 0.7, marginTop: '2px' }}>{negocio}</div>}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <button onClick={() => compartirBadge(insights)} title="Descarga tu tarjeta para Instagram, Facebook, WhatsApp o imprimir" style={{
                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '10px 16px', borderRadius: '9999px', fontSize: '13px', fontWeight: 800, fontFamily: 'inherit',
                    border: '1px solid rgba(220,178,74,0.75)', background: 'linear-gradient(180deg,#E7C86A,#DCB24A)', color: '#25201A',
                    boxShadow: '0 4px 14px rgba(220,178,74,0.35)',
                  }}><IconImagen /> Compartir mi distinción</button>
                  {tier >= 3 && (
                    <button onClick={() => exportarReporte(insights)} title="Descargar / imprimir el reporte completo (PDF)" style={{
                      cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '9px 14px', borderRadius: '9999px', fontSize: '13px', fontWeight: 700, fontFamily: 'inherit',
                      border: '1px solid rgba(220,178,74,0.5)', background: 'rgba(220,178,74,0.14)', color: '#F6F0E0',
                    }}><IconDescarga /> PDF</button>
                  )}
                </div>
                <span style={{ fontSize: '10.5px', color: 'rgba(246,240,224,0.6)', textAlign: 'right', maxWidth: '240px', lineHeight: 1.35 }}>
                  Compártela en Instagram, Facebook, tu estado de WhatsApp — o imprímela para tu local.
                </span>
              </div>
            </div>

            <div style={{ padding: 'clamp(16px, 4.5vw, 24px) clamp(16px, 4.5vw, 24px) 28px' }}>
              {/* ALERTAS PROACTIVAS */}
              {avisos && avisos.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                  {avisos.map((a, i) => (
                    <div key={i} style={{
                      display: 'flex', gap: '10px', alignItems: 'center', padding: '12px 15px', borderRadius: '13px',
                      background: a.tono === 'alta' ? 'rgba(191,80,40,0.16)' : 'rgba(220,178,74,0.12)',
                      border: `1px solid ${a.tono === 'alta' ? 'rgba(220,120,74,0.45)' : 'rgba(220,178,74,0.3)'}`,
                      fontSize: '13.5px', lineHeight: 1.45, fontWeight: 600,
                    }}>
                      <span style={{ fontSize: '17px' }}>{a.icon}</span><span>{a.text}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* LECTURA DEL CONSULTOR — palpita para llamar la atención */}
              {lectura && (
                <div style={{
                  padding: '18px 20px', borderRadius: '16px',
                  background: 'linear-gradient(135deg, rgba(124,182,137,0.16), rgba(16,28,18,0.4))',
                  border: '1px solid rgba(124,182,137,0.3)', borderLeft: '4px solid #6FB880',
                  animation: 'ojoGlow 2.8s ease-in-out infinite',
                }}>
                  <div style={{ fontSize: '11.5px', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#8FD3A0', fontWeight: 800, marginBottom: '8px' }}>
                    🔎 La lectura de tu consultor · IA + datos
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: '13px', color: 'rgba(243,238,226,0.75)', lineHeight: 1.5 }}>
                    Cruzamos tus números con Inteligencia Artificial para decirte no solo qué pasó, sino <strong>qué hacer esta semana</strong> para vender más.
                  </p>
                  <p style={{ margin: 0, fontSize: '15.5px', lineHeight: 1.65, color: '#F3EEE2', fontWeight: 500 }}>{lectura}</p>
                  <div style={{ marginTop: '10px', fontSize: '12px', fontStyle: 'italic', opacity: 0.7 }}>— Tu consultor En Malinalco</div>
                </div>
              )}

              {/* DIAGNÓSTICO DEL JAGUAR — lo que Google jamás te dirá */}
              {diagnostico && (() => {
                const visibles = tier >= 2 ? diagnostico.items : diagnostico.items.slice(0, 1)
                const ocultos = diagnostico.items.length - visibles.length
                const TAG = {
                  facebook: ['#9DB8FF', 'rgba(120,150,255,.45)', 'rgba(66,103,178,.18)'],
                  instagram: ['#F3A6D0', 'rgba(225,48,108,.45)', 'rgba(225,48,108,.14)'],
                  google: ['#A8D1FF', 'rgba(66,133,244,.45)', 'rgba(66,133,244,.14)'],
                  whatsapp: ['#8FD3A0', 'rgba(111,184,128,.45)', 'rgba(37,211,102,.12)'],
                  historias: ['#E7C86A', 'rgba(220,178,74,.5)', 'rgba(220,178,74,.12)'],
                  competencia: ['#F0A890', 'rgba(230,140,110,.45)', 'rgba(200,90,60,.14)'],
                }
                return (
                  <div className="ventaja-card" style={{
                    borderRadius: '20px', overflow: 'hidden', position: 'relative', marginTop: '18px',
                    border: '1px solid rgba(220,178,74,0.55)',
                    background: 'radial-gradient(560px 220px at 85% -20%, rgba(220,178,74,0.26), transparent 68%), linear-gradient(160deg, #203A26 0%, #10190F 100%)',
                  }}>
                    <div className="ventaja-top" style={{ height: '4px', width: '100%' }} />
                    <div style={{ padding: '18px 20px 6px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                      <OjoJaguar size={34} style={{ flexShrink: 0, animation: 'ojoGlow 2.6s ease-in-out infinite', filter: 'drop-shadow(0 3px 10px rgba(220,178,74,0.6))' }} />
                      <div>
                        <div style={{ display: 'inline-block', fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase', fontWeight: 800, color: '#1F1A12', background: 'linear-gradient(180deg,#F0D77A,#DCB24A)', padding: '3px 10px', borderRadius: '9999px', marginBottom: '6px' }}>Diagnóstico del Jaguar</div>
                        <div className="ventaja-title" style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: 'clamp(19px, 5.2vw, 23px)', fontWeight: 700, lineHeight: 1.1 }}>Lo que Google jamás te dirá</div>
                        <div style={{ fontSize: '13px', color: 'rgba(243,238,226,0.72)', marginTop: '6px', lineHeight: 1.5 }}>Tus últimos 30 días, leídos contra los negocios de tu categoría: el problema, qué hacer y cuánto vale.</div>
                      </div>
                    </div>
                    <div style={{ padding: '4px 14px 14px' }}>
                      {visibles.length === 0 && (
                        <div style={{ padding: '14px 8px', fontSize: '14px', lineHeight: 1.55, color: '#F3EEE2', borderTop: '1px solid rgba(220,178,74,0.14)' }}>
                          {diagnostico.conDatos
                            ? 'Todo en orden: ningún canal se te está fugando contra tu categoría. Sigue así y revisa la semana que entra.'
                            : `Llevas ${diagnostico.vistas} visitas en 30 días. Con 10 o más, el Jaguar te dice por qué red se te van los clientes y cuánto valen. Comparte tu ficha hoy para acelerarlo.`}
                        </div>
                      )}
                      {visibles.map((d, i) => {
                        const [col, bor, bg] = TAG[d.red] || TAG.historias
                        return (
                          <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexWrap: 'wrap', padding: '14px 8px', borderTop: '1px solid rgba(220,178,74,0.14)' }}>
                            <span style={{ flexShrink: 0, minWidth: '92px', textAlign: 'center', fontSize: '10.5px', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '5px 8px', borderRadius: '8px', color: col, border: `1px solid ${bor}`, background: bg }}>{d.tag}</span>
                            <div style={{ flex: '1 1 220px', fontSize: '14px', lineHeight: 1.5, color: '#F3EEE2' }}>
                              <strong style={{ color: '#F6E7B0' }}>{d.titulo}</strong> {d.texto}
                              <span style={{ display: 'block', marginTop: '4px', color: '#CFE9D5', fontWeight: 600 }}>→ {d.accion}</span>
                              <span style={{ display: 'inline-block', marginTop: '6px', fontSize: '11.5px', fontWeight: 800, color: '#1F1A12', background: 'linear-gradient(180deg,#9EDBAE,#6FB880)', padding: '2px 9px', borderRadius: '999px' }}>{d.impacto}</span>
                              {d.post && <PostListo post={d.post} red={d.red} />}
                            </div>
                          </div>
                        )
                      })}
                      {ocultos > 0 && (
                        <a href="#planes" style={{ display: 'block', margin: '4px 8px 0', padding: '12px 14px', borderRadius: '12px', fontSize: '13.5px', color: '#F3EEE2', background: 'rgba(220,178,74,0.10)', border: '1px dashed rgba(220,178,74,0.45)', textDecoration: 'none' }}>
                          🔒 El Jaguar encontró <strong style={{ color: '#F6E7B0' }}>{ocultos} {ocultos === 1 ? 'diagnóstico más' : 'diagnósticos más'}</strong> en tu negocio. Desbloquéalos con Cuāuhtli →
                        </a>
                      )}
                    </div>
                  </div>
                )
              })()}

              {/* SEGUIMIENTO — ¿funcionó lo que te recomendó el Jaguar? */}
              {seguimiento && (seguimiento.activos.length > 0 || seguimiento.cerrados.length > 0) && (() => {
                const redesVisibles = tier >= 2 ? null : new Set((diagnostico?.items || []).slice(0, 1).map((d) => d.red))
                const act = seguimiento.activos.filter((x) => !redesVisibles || redesVisibles.has(x.red))
                const logros = seguimiento.cerrados.filter((x) => x.estado === 'logrado' && (!redesVisibles || redesVisibles.has(x.red)))
                if (!act.length && !logros.length) return null
                const EST = {
                  mejoro: ['✓', '#8FD3A0', 'rgba(111,184,128,.14)', 'rgba(111,184,128,.45)', '¡Funcionó!'],
                  igual: ['↻', '#E7C86A', 'rgba(220,178,74,.10)', 'rgba(220,178,74,.4)', 'Aún sin cambio'],
                  bajo: ['!', '#F0A890', 'rgba(200,90,60,.12)', 'rgba(230,140,110,.45)', 'Bajó: actúa hoy'],
                  midiendo: ['…', '#C9C2B2', 'rgba(242,237,227,.05)', 'rgba(242,237,227,.18)', 'Midiendo'],
                  en_curso: ['◷', '#C9C2B2', 'rgba(242,237,227,.05)', 'rgba(242,237,227,.18)', 'En curso'],
                }
                return (
                  <div style={{ marginTop: '16px', borderRadius: '18px', padding: '16px 16px 8px', border: '1px solid rgba(111,184,128,0.35)', background: 'linear-gradient(160deg, rgba(32,58,38,0.65), rgba(16,25,15,0.85))' }}>
                    <div style={{ fontSize: '11.5px', letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 800, color: '#8FD3A0', marginBottom: '4px' }}>📈 ¿Funcionó? · Seguimiento del Jaguar</div>
                    <div style={{ fontSize: '13px', color: 'rgba(243,238,226,0.72)', marginBottom: '8px', lineHeight: 1.5 }}>Medimos cada consejo contra tu punto de partida. A los 7 días ves si movió la aguja.</div>
                    {logros.map((x) => (
                      <div key={x.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '10px 4px', borderTop: '1px solid rgba(111,184,128,0.15)', fontSize: '14px', color: '#F3EEE2', lineHeight: 1.5 }}>
                        <span style={{ flexShrink: 0, width: '26px', height: '26px', borderRadius: '8px', display: 'grid', placeItems: 'center', background: 'linear-gradient(180deg,#F0D77A,#DCB24A)', color: '#1F1A12', fontWeight: 800 }}>🏆</span>
                        <div><strong style={{ color: '#F6E7B0' }}>Logrado:</strong> {x.accion} <span style={{ opacity: 0.75 }}>({Math.round(Number(x.valor_base) * 10) / 10} → {Math.round(Number(x.valor_final) * 10) / 10})</span></div>
                      </div>
                    ))}
                    {act.map((x) => {
                      const [ic, col, bg, bor, lbl] = EST[x.estado] || EST.midiendo
                      return (
                        <div key={x.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '10px 4px', borderTop: '1px solid rgba(111,184,128,0.15)', fontSize: '14px', color: '#F3EEE2', lineHeight: 1.5 }}>
                          <span style={{ flexShrink: 0, width: '26px', height: '26px', borderRadius: '8px', display: 'grid', placeItems: 'center', color: col, background: bg, border: `1px solid ${bor}`, fontWeight: 800 }}>{ic}</span>
                          <div>
                            <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: col }}>{lbl}</span>
                            <div>
                              {x.estado === 'en_curso' && <>“{x.accion}” <span style={{ opacity: 0.7 }}>· resultado en {x.faltan} {x.faltan === 1 ? 'día' : 'días'}</span></>}
                              {x.estado === 'midiendo' && <>“{x.accion}” <span style={{ opacity: 0.7 }}>· aún pocas visitas para medir; comparte tu ficha</span></>}
                              {x.estado === 'mejoro' && <><strong style={{ color: '#CFE9D5' }}>{x.resumen}</strong> en {x.dias} días. Sigue así.</>}
                              {x.estado === 'igual' && <>{x.resumen}. ¿Ya lo hiciste? “{x.accion}”</>}
                              {x.estado === 'bajo' && <>{x.resumen}. Hazlo hoy: “{x.accion}”</>}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}

              {/* 3 ACCIONES DE LA SEMANA */}
              {acciones && acciones.length > 0 && (
                <>
                  <H2>Tus 3 acciones de la semana</H2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {acciones.map((a, i) => (
                      <div key={i} style={{
                        display: 'flex', gap: '14px', alignItems: 'center', padding: '13px 16px', borderRadius: '14px',
                        background: 'rgba(220,178,74,0.08)', border: '1px solid rgba(220,178,74,0.22)',
                      }}>
                        <div style={{
                          flexShrink: 0, width: '30px', height: '30px', borderRadius: '50%', display: 'grid', placeItems: 'center',
                          background: 'linear-gradient(135deg,#E7C86A,#B98A16)', color: '#1C2E1E', fontWeight: 800, fontFamily: "'Fraunces', Georgia, serif",
                        }}>{i + 1}</div>
                        <div style={{ fontSize: '14px', lineHeight: 1.5 }}><span style={{ marginRight: '6px' }}>{a.icon}</span>{a.text}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* KPIs */}
              <H2>Tus números</H2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {salud && (
                  <Kpi label="Salud de tu ficha" value={`${salud.score}/100`} accent={salud.score >= 85 ? '#3E9E59' : salud.score >= 60 ? ORO : '#BF5028'}
                    sub={saludSub} />
                )}
                {tasa && tasa.pct !== null && (
                  <Kpi label="Tasa de contacto" value={`${tasa.pct}%`} sub={tasaSub} />
                )}
                {ranking && (
                  <Kpi label="Tu lugar en la categoría" value={`#${ranking.pos} de ${ranking.n}`} accent={ranking.pos === 1 ? '#3E9E59' : ORO}
                    sub={ranking.pos === 1 ? '¡Primer lugar del pueblo este mes!' : 'Por tus vistas de este mes'} />
                )}
                {vPct !== null && (
                  <Kpi
                    label="Vistas"
                    accent={vPct > 0 ? '#3E9E59' : vPct < 0 ? '#BF5028' : ORO}
                    value={<span style={{ color: vPct > 0 ? '#5FB874' : vPct < 0 ? '#E08A5A' : '#F6F0E0' }}>{vPct > 0 ? '▲' : vPct < 0 ? '▼' : '■'} {Math.abs(vPct)}%</span>}
                    sub={`vs. mes pasado — ${vistasRazon}`}
                  />
                )}
              </div>

              {/* VALOR / ROI — "tu mensualidad en perspectiva" (Cuāuhtli+) */}
              {roi && roi.contactos > 0 && (
                <>
                  <H2>Tu mensualidad, en perspectiva</H2>
                  <div style={{
                    padding: '18px 20px', borderRadius: '16px',
                    background: 'radial-gradient(420px 160px at 88% -40%, rgba(220,178,74,0.22), transparent 70%), linear-gradient(135deg, rgba(220,178,74,0.14), rgba(16,28,18,0.4))',
                    border: '1px solid rgba(220,178,74,0.35)', borderLeft: '4px solid #DCB24A',
                  }}>
                    <div style={{ fontSize: '11.5px', letterSpacing: '0.1em', textTransform: 'uppercase', color: ORO, fontWeight: 800, marginBottom: '8px' }}>
                      💰 El valor que te generamos este mes
                    </div>
                    <p style={{ margin: 0, fontSize: '15.5px', lineHeight: 1.6, color: '#F3EEE2', fontWeight: 500 }}>
                      Este mes generaste <strong>{roi.contactos} {roi.contactos === 1 ? 'contacto' : 'contactos'}</strong>.
                      {' '}Si cierras <strong>{roi.cierreTexto}</strong> con un ticket de <strong>{pesos(roi.ticket)}</strong>,
                      {' '}son <strong style={{ color: '#8FD3A0' }}>~{pesos(roi.ingreso)} potenciales</strong>.
                      {' '}Tu plan cuesta <strong>{pesos(roi.precio)}</strong>
                      {roi.retorno >= 1 ? <> → <strong style={{ color: ORO }}>{roi.retorno}× de retorno.</strong></> : <>.</>}
                    </p>
                    <div style={{ marginTop: '10px', fontSize: '12px', color: 'rgba(246,240,224,0.6)', lineHeight: 1.5, fontStyle: 'italic' }}>
                      Estimado con supuestos conservadores (cierre y ticket por giro), sin contar a quienes llegaron sin avisar. Esto es lo que Google no te traduce: tus números en pesos.
                    </div>
                  </div>
                </>
              )}

              {/* OPORTUNIDAD PERDIDA — "lo que se quedó en la mesa" (Cuāuhtli+) */}
              {oportunidad && (
                <>
                  <H2>Lo que se quedó en la mesa</H2>
                  <div style={{
                    padding: '18px 20px', borderRadius: '16px',
                    background: 'radial-gradient(420px 160px at 88% -40%, rgba(191,80,40,0.20), transparent 70%), linear-gradient(135deg, rgba(191,80,40,0.12), rgba(16,28,18,0.4))',
                    border: '1px solid rgba(220,120,74,0.35)', borderLeft: '4px solid #D9743C',
                  }}>
                    <div style={{ fontSize: '11.5px', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#E8A074', fontWeight: 800, marginBottom: '8px' }}>
                      🫙 Visitas que no se volvieron cliente
                    </div>
                    <p style={{ margin: 0, fontSize: '15.5px', lineHeight: 1.6, color: '#F3EEE2', fontWeight: 500 }}>
                      Este mes <strong>{oportunidad.visitas}</strong> personas te vieron y <strong>{oportunidad.noContacto}</strong> no te escribieron.
                      {' '}Si solo <strong>{oportunidad.capturaTexto}</strong> lo hubiera hecho y cerraras <strong>{oportunidad.cierreTexto}</strong>,
                      {' '}son <strong style={{ color: '#E8A074' }}>~{pesos(oportunidad.ingreso)}</strong> que se fueron con alguien más.
                    </p>
                    <div style={{ marginTop: '10px', fontSize: '12px', color: 'rgba(246,240,224,0.6)', lineHeight: 1.5, fontStyle: 'italic' }}>
                      Estimado conservador. La buena noticia: casi siempre se recupera con una mejor <strong>foto principal</strong> y <strong>precios visibles</strong>.
                    </div>
                  </div>
                </>
              )}

              {/* META DEL MES */}
              {meta && (
                <>
                  <H2>Meta del mes</H2>
                  {meta.meta ? (
                    <div style={{
                      padding: '18px 20px', borderRadius: '18px',
                      background: 'radial-gradient(420px 160px at 90% -40%, rgba(124,182,137,0.18), transparent 70%), linear-gradient(160deg, rgba(124,182,137,0.12), rgba(16,28,18,0.35))',
                      border: '1px solid rgba(124,182,137,0.3)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '12px' }}>
                        <div>
                          <div style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: '28px', fontWeight: 600, lineHeight: 1, color: '#F6F0E0' }}>
                            {meta.actual}<span style={{ fontSize: '16px', opacity: 0.6, fontWeight: 500 }}> / {meta.meta}</span>
                          </div>
                          <div style={{ fontSize: '11.5px', letterSpacing: '0.04em', textTransform: 'uppercase', opacity: 0.6, marginTop: '4px', fontWeight: 600 }}>contactos este mes</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{
                            fontFamily: "'Fraunces', Georgia, serif", fontSize: '22px', fontWeight: 600,
                            color: meta.pct >= 100 ? '#8FD3A0' : ORO,
                          }}>{meta.pct}%</span>
                          <button onClick={() => { setMetaInput(String(meta.meta)); setEditMeta(true) }} style={{ cursor: 'pointer', background: 'none', border: 'none', color: 'rgba(246,240,224,0.65)', fontSize: '12px', fontWeight: 700 }}>Editar</button>
                        </div>
                      </div>
                      <div style={{
                        position: 'relative', height: '14px', borderRadius: '9999px',
                        background: 'rgba(0,0,0,0.3)', overflow: 'hidden', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.4)',
                      }}>
                        <div style={{
                          position: 'relative', width: `${Math.max(meta.pct, 3)}%`, height: '100%', borderRadius: '9999px',
                          background: meta.pct >= 100 ? 'linear-gradient(90deg,#6FB880,#3E9E59)' : 'linear-gradient(90deg,#F0D77A,#DCB24A,#B98A16)',
                          boxShadow: meta.pct >= 100 ? '0 0 14px rgba(111,184,128,0.6)' : '0 0 14px rgba(220,178,74,0.55)',
                          transition: 'width 0.6s ease',
                        }}>
                          <div style={{ position: 'absolute', inset: 0, borderRadius: '9999px', background: 'linear-gradient(180deg, rgba(255,255,255,0.35), rgba(255,255,255,0) 55%)' }} />
                        </div>
                      </div>
                      <div style={{ fontSize: '12.5px', opacity: 0.82, marginTop: '10px', fontWeight: 500 }}>
                        {meta.pct >= 100 ? '🎉 ¡Meta cumplida este mes!' : `Te faltan ${Math.max(0, meta.meta - meta.actual)} para tu meta. ¡Tú puedes!`}
                      </div>
                    </div>
                  ) : editMeta ? null : (
                    <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(220,178,74,0.08)', border: '1px dashed rgba(220,178,74,0.4)', fontSize: '13.5px', lineHeight: 1.55 }}>
                      Este mes tuviste <strong>{tasa?.vistas ?? 0} visitas</strong>. ¿Te pones una meta de contactos y ves tu avance cada vez que entras a tu perfil?{' '}
                      <button onClick={() => { setMetaInput(String(meta.sugerida || 10)); setEditMeta(true) }} style={{ cursor: 'pointer', background: 'none', border: 'none', color: ORO, fontWeight: 700, fontSize: '13.5px' }}>Poner mi meta (sugerida: {meta.sugerida}) →</button>
                    </div>
                  )}
                  {editMeta && (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px', alignItems: 'center' }}>
                      <input type="number" min="1" value={metaInput} onChange={(e) => setMetaInput(e.target.value)} placeholder="Ej. 20"
                        style={{ width: '110px', padding: '9px 12px', borderRadius: '10px', border: '1px solid rgba(220,178,74,0.4)', background: 'rgba(0,0,0,0.25)', color: '#F6F0E0', fontSize: '14px' }} />
                      <button onClick={guardarMeta} disabled={savingMeta} style={{ cursor: 'pointer', padding: '9px 16px', borderRadius: '10px', border: 'none', background: 'linear-gradient(180deg,#E7C86A,#DCB24A)', color: '#25201A', fontWeight: 700, fontSize: '14px' }}>{savingMeta ? 'Guardando…' : 'Guardar'}</button>
                      <button onClick={() => setEditMeta(false)} style={{ cursor: 'pointer', background: 'none', border: 'none', color: 'rgba(246,240,224,0.6)', fontSize: '13px' }}>Cancelar</button>
                    </div>
                  )}
                </>
              )}

              {/* RECOMENDACIONES POR RED */}
              {redes.length > 0 && (
                <>
                  <H2>Top 3 recomendaciones para tu negocio por red social</H2>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                    {redes.map((k) => (
                      <button key={k} onClick={() => setRed(k)} style={{
                        cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '7px 14px', borderRadius: '9999px', fontSize: '13px', fontWeight: 700, fontFamily: 'inherit',
                        border: `1px solid ${k === redActiva ? ORO : 'rgba(246,240,224,0.2)'}`,
                        background: k === redActiva ? 'rgba(220,178,74,0.22)' : 'transparent', color: '#F6F0E0',
                        opacity: k === redActiva ? 1 : 0.78,
                      }}><BrandIcon red={k} /> {RED_META[k]?.label || k}</button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {(recosPorRed[redActiva] || []).map((r, i) => (
                      <div key={i} style={{
                        display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '11px 14px', borderRadius: '12px',
                        background: 'rgba(124,182,137,0.10)', border: '1px solid rgba(124,182,137,0.22)', fontSize: '13.5px', lineHeight: 1.5,
                      }}>
                        <span aria-hidden="true" style={{ fontSize: '16px' }}>{r.icon}</span>
                        <span>{r.text}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* FASE 2 — escalonada por tier: Tendencia (todos) · hora+geo (Cuāuhtli+) · atribución (Ocēlōtl) */}
              {fase2 && (
                <>
                  {/* Tendencia — la probada real, en todos los planes */}
                  <H2>Tendencia</H2>
                  {fase2.total > 0 ? <Tendencia serie={fase2.serie} />
                    : <Vacio>Estamos recopilando datos de tu ficha. En cuanto tengas visitas verás aquí tu tendencia diaria.</Vacio>}

                  {/* ¿A qué hora? + ¿De dónde? — Cuāuhtli en adelante */}
                  {tier >= 2 ? (
                    <>
                      <H2>¿A qué hora te buscan?</H2>
                      {fase2.total > 0 ? <Heatmap hm={fase2.heatmap} />
                        : <Vacio>Pronto sabrás los días y horas en que más te buscan, para publicar en el mejor momento.</Vacio>}

                      <H2>¿De dónde vienen?</H2>
                      {fase2.geo.total > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                          {fase2.geo.filas.map((g, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                              <div style={{ width: 'clamp(120px, 34%, 190px)', opacity: 0.85 }}>{g.label}</div>
                              <div style={{ flex: 1, height: '10px', borderRadius: '9999px', background: 'rgba(246,240,224,0.08)', overflow: 'hidden' }}>
                                <div style={{ width: `${g.pct}%`, height: '100%', background: 'linear-gradient(90deg,#E7C86A,#3A6B47)' }} />
                              </div>
                              <div style={{ width: '42px', textAlign: 'right', fontWeight: 700 }}>{g.pct}%</div>
                            </div>
                          ))}
                        </div>
                      ) : <Vacio>Cuando tengas más visitas, aquí verás de qué ciudades llega tu público (Ciudad de México, Toluca, Cuernavaca…) para enfocar tu promoción.</Vacio>}
                    </>
                  ) : (
                    <a href="#planes" onClick={() => setOpen(false)} style={{
                      display: 'block', margin: '16px 0 0', padding: '13px 16px', borderRadius: '13px', textDecoration: 'none',
                      background: 'rgba(220,178,74,0.08)', border: '1px dashed rgba(220,178,74,0.5)', color: 'rgba(246,240,224,0.9)', fontSize: '13px', lineHeight: 1.5,
                    }}>
                      🔒 Con <strong style={{ color: ORO }}>Cuāuhtli</strong>: <strong>a qué hora</strong> te buscan y <strong>de qué ciudades</strong> llega tu público. <span style={{ color: ORO, fontWeight: 700, whiteSpace: 'nowrap' }}>Mejorar mi plan →</span>
                    </a>
                  )}

                  {/* Atribución (la joya) — solo Ocēlōtl */}
                  {tier >= 3 ? (
                    <>
                      <H2>De dónde llegan tus clientes</H2>
                      {fase2.atribucion.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                          {fase2.atribucion.slice(0, 8).map((a, i) => (
                            <div key={i} style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px',
                              padding: '10px 14px', borderRadius: '12px', background: 'rgba(220,178,74,0.08)', border: '1px solid rgba(220,178,74,0.2)', fontSize: '13px',
                            }}>
                              <span>{a.icono || '🔗'} <strong>{a.nombre || a.slug || a.ref}</strong></span>
                              <span style={{ whiteSpace: 'nowrap', opacity: 0.9 }}>{a.vistas} vistas · {a.contactos} contactos</span>
                            </div>
                          ))}
                        </div>
                      ) : <Vacio>Cuando una de nuestras historias o eventos te mande visitas, aquí verás exactamente cuántas — la prueba de que lo que hacemos por el pueblo te llega a la caja.</Vacio>}
                    </>
                  ) : (
                    <a href="#planes" onClick={() => setOpen(false)} style={{
                      display: 'block', margin: '16px 0 0', padding: '13px 16px', borderRadius: '13px', textDecoration: 'none',
                      background: 'rgba(124,182,137,0.08)', border: '1px dashed rgba(124,182,137,0.5)', color: 'rgba(246,240,224,0.9)', fontSize: '13px', lineHeight: 1.5,
                    }}>
                      🔒 Con <strong style={{ color: '#8FD3A0' }}>Ocēlōtl</strong>: qué <strong>historia o evento</strong> te trae cada cliente — la prueba de que el pueblo te llega a la caja. <span style={{ color: '#8FD3A0', fontWeight: 700, whiteSpace: 'nowrap' }}>Mejorar mi plan →</span>
                    </a>
                  )}
                </>
              )}

              {/* UPSELL por tier — desbloquea la siguiente capa de inteligencia */}
              {tier === 1 && (
                <a href="#planes" onClick={() => setOpen(false)} style={{
                  display: 'block', marginTop: '22px', padding: '16px 18px', borderRadius: '16px', textDecoration: 'none',
                  background: 'linear-gradient(135deg, rgba(220,178,74,0.16), rgba(16,28,18,0.4))', border: '1px dashed rgba(220,178,74,0.5)', color: '#F6F0E0',
                }}>
                  <div style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: '4px' }}>🔒 Con <span style={{ color: ORO }}>Cuāuhtli</span> desbloqueas tu Consultor con IA</div>
                  <div style={{ fontSize: '13px', opacity: 0.85, lineHeight: 1.5 }}>Te dice <strong>qué hacer esta semana</strong>, tus Top 3 recomendaciones por red, tu ranking en el pueblo, <strong>a qué hora y de qué ciudades te buscan</strong>, alertas y metas. <span style={{ color: ORO, fontWeight: 700 }}>Mejorar mi plan →</span></div>
                </a>
              )}
              {tier === 2 && (
                <a href="#planes" onClick={() => setOpen(false)} style={{
                  display: 'block', marginTop: '22px', padding: '16px 18px', borderRadius: '16px', textDecoration: 'none',
                  background: 'linear-gradient(135deg, rgba(124,182,137,0.14), rgba(16,28,18,0.4))', border: '1px dashed rgba(124,182,137,0.5)', color: '#F6F0E0',
                }}>
                  <div style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: '4px' }}>🔒 Con <span style={{ color: '#8FD3A0' }}>Ocēlōtl</span> ves qué te trae cada cliente</div>
                  <div style={{ fontSize: '13px', opacity: 0.85, lineHeight: 1.5 }}>La <strong>atribución completa</strong> —qué historia o evento te trajo clientes— y <strong>exportas tu reporte</strong> (PDF e imagen) para presumirlo. <span style={{ color: '#8FD3A0', fontWeight: 700 }}>Mejorar mi plan →</span></div>
                </a>
              )}

              {/* SELLO VS GOOGLE — "La ventaja del Jaguar" */}
              <div className="ventaja-card" style={{
                marginTop: '26px', borderRadius: '20px', overflow: 'hidden', position: 'relative',
                border: '1px solid rgba(220,178,74,0.55)',
                background: 'radial-gradient(560px 220px at 85% -20%, rgba(220,178,74,0.28), transparent 68%), linear-gradient(160deg, #203A26 0%, #10190F 100%)',
              }}>
                {/* Barra superior dorada con brillo que recorre */}
                <div className="ventaja-top" style={{ height: '4px', width: '100%' }} />
                <div style={{ padding: '20px 22px 8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <OjoJaguar size={34} style={{ filter: 'drop-shadow(0 3px 10px rgba(220,178,74,0.6))', flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{
                        display: 'inline-block', fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase', fontWeight: 800,
                        color: '#1F1A12', background: 'linear-gradient(180deg,#F0D77A,#DCB24A)', padding: '3px 10px', borderRadius: '9999px',
                        boxShadow: '0 2px 8px rgba(220,178,74,0.4)', marginBottom: '6px',
                      }}>La ventaja del Jaguar</div>
                      <div className="ventaja-title" style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: 'clamp(19px, 5.2vw, 23px)', fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.1 }}>Lo que Google jamás te dará</div>
                    </div>
                  </div>
                </div>
                <div style={{ padding: '8px 14px 18px' }}>
                  {VS_GOOGLE.map((t, i) => (
                    <div key={i} style={{
                      display: 'flex', gap: '12px', alignItems: 'center', padding: '11px 10px',
                      borderTop: i === 0 ? 'none' : '1px solid rgba(220,178,74,0.12)',
                    }}>
                      <span style={{
                        flexShrink: 0, width: '26px', height: '26px', borderRadius: '8px', display: 'grid', placeItems: 'center',
                        background: 'linear-gradient(135deg, rgba(111,184,128,0.25), rgba(62,158,89,0.12))',
                        border: '1px solid rgba(111,184,128,0.4)',
                      }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8FD3A0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      </span>
                      <span style={{ fontSize: '13.5px', lineHeight: 1.45, color: '#F3EEE2' }}>{t}</span>
                    </div>
                  ))}
                </div>
              </div>

              <p style={{ margin: '22px 0 0', fontSize: '12px', color: 'rgba(246,240,224,0.55)', lineHeight: 1.5 }}>
                🌎 La geografía es aproximada y sin datos personales.
              </p>
            </div>
          </div>
        </div>
        </>
      )}
    </>
  )
}

// Publicación lista: el texto ya escrito con su enlace medido. Copiar o compartir.
function PostListo({ post, red }) {
  const [ok, setOk] = useState(false)
  const nombre = { facebook: 'Facebook', instagram: 'Instagram', whatsapp: 'WhatsApp', google: 'Google' }[red] || 'tus redes'
  const copiar = async () => {
    try { await navigator.clipboard.writeText(post); setOk(true); setTimeout(() => setOk(false), 2200) } catch { /* sin portapapeles */ }
  }
  const compartir = async () => {
    if (red === 'whatsapp') { window.open(`https://wa.me/?text=${encodeURIComponent(post)}`, '_blank', 'noopener'); return }
    if (navigator.share) { try { await navigator.share({ text: post }) } catch { /* cancelado */ } } else copiar()
  }
  return (
    <div style={{ marginTop: '10px', borderRadius: '12px', border: '1px solid rgba(220,178,74,0.3)', background: 'rgba(0,0,0,0.18)', padding: '10px 12px' }}>
      <div style={{ fontSize: '10.5px', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#E7C86A', marginBottom: '6px' }}>Tu publicación, lista para {nombre}</div>
      <div style={{ fontSize: '13px', lineHeight: 1.5, color: 'rgba(243,238,226,0.85)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{post}</div>
      <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
        <button type="button" onClick={copiar} style={{ cursor: 'pointer', border: 'none', borderRadius: '999px', padding: '8px 14px', fontWeight: 800, fontSize: '13px', color: '#1F1A12', background: 'linear-gradient(180deg,#F0D77A,#DCB24A)' }}>{ok ? '✓ Copiado' : 'Copiar mi publicación'}</button>
        <button type="button" onClick={compartir} style={{ cursor: 'pointer', borderRadius: '999px', padding: '8px 14px', fontWeight: 700, fontSize: '13px', color: '#F3EEE2', background: 'transparent', border: '1px solid rgba(243,238,226,0.3)' }}>{red === 'whatsapp' ? 'Enviar por WhatsApp' : 'Compartir'}</button>
      </div>
      <div style={{ marginTop: '6px', fontSize: '11.5px', color: 'rgba(243,238,226,0.55)' }}>El enlace va etiquetado: cada visita que traiga se cuenta sola en tu seguimiento.</div>
    </div>
  )
}
