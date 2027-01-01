// Horarios del panel como barras: escala del día, tramos y textos. Funciones puras.
// Las horas llegan como "HH:MM"; un cierre menor o igual a la apertura es del día siguiente.

const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }

// "13:30" → "1:30 p.m."
export function hora12(t, conMeridiano = true) {
  const [H, M] = t.split(':').map(Number)
  const h = `${H % 12 || 12}:${String(M).padStart(2, '0')}`
  return conMeridiano ? `${h} ${H < 12 ? 'a.m.' : 'p.m.'}` : h
}

// "1:00 a 7:00 p.m." · "9:00 a.m. a 6:00 p.m."
export function rango(a, b) {
  const igual = (min(a) < 720) === (min(b) < 720)
  return `${hora12(a, !igual)} a ${hora12(b)}`
}

// Para barras angostas: "1 a 7 p.m." · "9 a 6" (la escala de arriba dice si es mañana o tarde).
export function rangoCorto(a, b, conMeridiano = true) {
  const igual = (min(a) < 720) === (min(b) < 720)
  const c = (t) => hora12(t, false).replace(':00', '')
  return `${c(a)} a ${c(b)}${igual && conMeridiano ? (min(b) < 720 ? ' a.m.' : ' p.m.') : ''}`
}

// Tramos abiertos de un día, en minutos desde su medianoche.
export function tramos(h) {
  if (h.is_closed) return []
  const ini = min(h.open_time)
  const sig = (t, desde) => { const x = min(t); return x <= desde ? x + 1440 : x }
  const fin = sig(h.close_time, ini)
  if (h.break_start && h.break_end) {
    const b1 = sig(h.break_start, ini)
    const b2 = sig(h.break_end, b1)
    // La comida solo parte la barra si cae dentro del horario.
    if (b2 < fin) return [[ini, b1, h.open_time, h.break_start], [b2, fin, h.break_end, h.close_time]]
  }
  return [[ini, fin, h.open_time, h.close_time]]
}

// De 6 am a 12 am; se estira si alguien abre antes o cierra después.
export function escala(hours) {
  const t = hours.flatMap(tramos)
  const ini = Math.min(360, ...t.map((x) => x[0]))
  const fin = Math.max(1440, ...t.map((x) => x[1]))
  const marcas = []
  for (let m = Math.ceil(ini / 360) * 360; m <= fin; m += 360) {
    marcas.push({ pct: ((m - ini) / (fin - ini)) * 100, texto: ['12 am', '6 am', '12 pm', '6 pm'][(m / 360) % 4] })
  }
  return { pct: (m) => ((m - ini) / (fin - ini)) * 100, marcas }
}

// Renglón para la vista previa: null si no hay horario guardado.
export function resumenHorario(hours) {
  const ab = (hours || []).filter((h) => !h.is_closed && h.open_time && h.close_time)
  if (!hours?.length) return null
  if (!ab.length) return 'Cerrado todos los días'
  const dias = ab.length === 1 ? '1 día' : `${ab.length} días`
  const t = ab.map((h) => rango(h.open_time.slice(0, 5), h.close_time.slice(0, 5)))
  return t.every((x) => x === t[0]) ? `${dias} · ${t[0]}` : `Abre ${dias} a la semana`
}
