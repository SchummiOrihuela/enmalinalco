'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabaseBrowser'
import { escala, hora12, rango, rangoCorto, tramos } from '@/lib/horarioBarra'
import { Placa } from './Vitrina'

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const ORDEN = [1, 2, 3, 4, 5, 6, 0]

// Franjas de media hora, de 00:00 a 23:30, para los menús.
const SLOTS = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

// Deja cualquier valor de la BD ("13:00:00") como "HH:MM".
const hhmm = (t, fallback) => (t ? t.slice(0, 5) : fallback)

// ¿Cabe el texto en la barra? Ancho aproximado de letra contra el de la barra más angosta.
const cabe = (texto, pct, letra, ancho) => texto.length * letra <= (pct / 100) * ancho

function Hora({ texto, valor, onChange }) {
  return (
    <label>
      {texto}
      <select className="vt-in" value={valor} onChange={(e) => onChange(e.target.value)}>
        {/* Una hora guardada fuera de la media hora (ej. 9:15) se conserva. */}
        {(SLOTS.includes(valor) ? SLOTS : [valor, ...SLOTS]).map((v) => <option key={v} value={v}>{hora12(v)}</option>)}
      </select>
    </label>
  )
}

function Barra({ h, esc }) {
  if (h.is_closed) return <span className="hb-cerrado">Cerrado</span>
  const t = tramos(h)
  return t.map(([a, b, ini, fin]) => {
    const izq = esc.pct(a)
    const pct = esc.pct(b) - izq
    const corto = rangoCorto(ini, fin, t.length === 1)
    const largo = cabe(rango(ini, fin), pct, 7, 500) ? rango(ini, fin) : corto
    const texto = <><span className="hb-largo">{largo}</span><span className="hb-corto">{corto}</span></>
    const dentro = cabe(corto, pct, 5.2, 160)
    return (
      <span key={a}>
        <span className="hb-tramo" style={{ left: `${izq}%`, width: `${pct}%` }}>{dentro && texto}</span>
        {!dentro && t.length === 1 && (
          <span className="hb-fuera" style={izq + pct < 55 ? { left: `${izq + pct}%` } : { right: `${100 - izq}%` }}>{texto}</span>
        )}
      </span>
    )
  })
}

// `children` (los cierres por temporada) va entre las barras y la placa de guardar.
export default function HoursForm({ businessId, initialHours, children }) {
  const [hours, setHours] = useState(() => DIAS.map((_, i) => {
    const h = initialHours?.find((x) => x.day_of_week === i)
    return {
      day_of_week: i,
      open_time: hhmm(h?.open_time, '09:00'),
      close_time: hhmm(h?.close_time, '18:00'),
      break_start: hhmm(h?.break_start, null),
      break_end: hhmm(h?.break_end, null),
      is_closed: h?.is_closed || false,
    }
  }))
  const [editando, setEditando] = useState(null)
  const [guardado, setGuardado] = useState(!!initialHours?.length)
  const [sucio, setSucio] = useState(false)
  const [msg, setMsg] = useState(null)

  const supabase = createClient()
  const router = useRouter()

  function cambiar(nuevas) {
    setHours(nuevas)
    setSucio(true)
    setMsg(null)
  }
  const update = (i, datos) => cambiar(hours.map((h) => (h.day_of_week === i ? { ...h, ...datos } : h)))

  function copiar(i) {
    const { open_time, close_time, break_start, break_end } = hours[i]
    cambiar(hours.map((h) => (h.is_closed ? h : { ...h, open_time, close_time, break_start, break_end })))
    setEditando(null)
  }

  async function handleSave() {
    setMsg('Guardando...')

    const filas = hours.map((h) => {
      const conComida = !h.is_closed && h.break_start && h.break_end
      return {
        business_id: businessId,
        day_of_week: h.day_of_week,
        open_time: h.is_closed ? null : h.open_time,
        close_time: h.is_closed ? null : h.close_time,
        break_start: conComida ? h.break_start : null,
        break_end: conComida ? h.break_end : null,
        is_closed: h.is_closed,
      }
    })

    const { error } = await supabase
      .from('business_hours')
      .upsert(filas, { onConflict: 'business_id,day_of_week' })

    if (error) { setMsg('Error: ' + error.message); return }
    setMsg('Horarios guardados.')
    setGuardado(true)
    setSucio(false)
    setEditando(null)
    // La vista previa y la guía de arranque leen el horario del servidor.
    router.refresh()
  }

  const esc = escala(hours)
  const abiertos = hours.filter((h) => !h.is_closed).length

  return (
    <>
      <div className="vt-cu">
        <div className="hb-fila" aria-hidden="true">
          <span />
          <div className="hb-esc">
            {esc.marcas.map((m) => <span key={m.pct} className={m.pct > 97 ? 'fin' : undefined} style={{ left: `${m.pct}%` }}>{m.texto}</span>)}
          </div>
          <span />
        </div>

        {ORDEN.map((i) => {
          const h = hours[i]
          const dia = DIAS[i]
          const comida = !!(h.break_start && h.break_end)
          const abierto = editando === i && !h.is_closed
          return (
            <div key={i}>
              <div className="hb-fila">
                <span className="hb-dia">{dia.slice(0, 3)}<s>{dia.slice(3)}</s></span>
                <button
                  type="button"
                  className="hb-barra"
                  aria-expanded={abierto}
                  aria-label={h.is_closed
                    ? `${dia}: cerrado. Abrir este día`
                    : `${dia}: ${rango(h.open_time, h.close_time)}${comida ? `, cierra de ${rango(h.break_start, h.break_end)}` : ''}. Cambiar`}
                  onClick={() => {
                    if (h.is_closed) { update(i, { is_closed: false }); setEditando(i) }
                    else setEditando(abierto ? null : i)
                  }}
                >
                  {esc.marcas.slice(1).filter((m) => m.pct < 99).map((m) => <span key={m.pct} className="hb-raya" style={{ left: `${m.pct}%` }} />)}
                  <Barra h={h} esc={esc} />
                </button>
                <button type="button" role="switch" className="hb-sw" aria-checked={!h.is_closed} aria-label={`${dia}: abierto`}
                  onClick={() => update(i, { is_closed: !h.is_closed })} />
              </div>

              {abierto && (
                <div className="hb-editor" role="group" aria-label={`Horario del ${dia.toLowerCase()}`}>
                  <div className="hb-horas">
                    <Hora texto="Abres" valor={h.open_time} onChange={(v) => update(i, { open_time: v })} />
                    {comida && <>
                      <Hora texto="Sales a comer" valor={h.break_start} onChange={(v) => update(i, { break_start: v })} />
                      <Hora texto="Regresas" valor={h.break_end} onChange={(v) => update(i, { break_end: v })} />
                    </>}
                    <Hora texto="Cierras" valor={h.close_time} onChange={(v) => update(i, { close_time: v })} />
                  </div>
                  <div className="hb-acc">
                    <button type="button" className="vt-suave" onClick={() => update(i, comida
                      ? { break_start: null, break_end: null }
                      : { break_start: '14:00', break_end: '16:00' })}>
                      {comida ? 'Quitar comida' : '+ Cerrar a mediodía'}
                    </button>
                    {abiertos > 1 && <button type="button" className="vt-suave" onClick={() => copiar(i)}>Copiar a los días que abres</button>}
                  </div>
                </div>
              )}
            </div>
          )
        })}
        <p className="vt-nota">Toca la barra de un día para cambiar la hora o agregar tu comida.</p>

        {children}
      </div>

      <Placa msg={msg} texto={!guardado ? 'Ajusta tu horario y guárdalo para que salga en tu ficha.'
        : sucio ? 'Tienes cambios sin guardar.'
        : abiertos ? <>Abierto <b>{abiertos === 1 ? '1 día' : `${abiertos} días`}</b> a la semana</> : 'Cerrado todos los días'}>
        <button type="button" onClick={handleSave} className="vt-btn">Guardar horarios</button>
      </Placa>
    </>
  )
}
