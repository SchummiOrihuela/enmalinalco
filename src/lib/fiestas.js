// Fechas de fiestas y festivales en /historias (hora de Malinalco).
//
// `evento` de una historia:
//   { hasta: '2026-12-19' }               → una sola vez: pasado ese día ya no se lista.
//   { desde: '12-16', hasta: '12-24' }    → cada año: se lista desde 60 días antes hasta su
//                                           último día, y al año siguiente vuelve sola.
// Las anuales no pueden cruzar de diciembre a enero.
import { hoyEnMalinalco } from './eventosLanding.js'

const DIAS_ANTES = 60
const DIA = 86400000

const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DIA)

// Próxima vez que cae un "MM-DD" (hoy cuenta).
function proximaFecha(mmdd, hoy) {
  const anio = Number(hoy.slice(0, 4))
  const f = `${anio}-${mmdd}`
  return f >= hoy ? f : `${anio + 1}-${mmdd}`
}

export function eventoVigente(evento, hoy = hoyEnMalinalco()) {
  if (!evento) return true
  if (!evento.desde) return hoy <= evento.hasta
  const fin = proximaFecha(evento.hasta, hoy)
  const inicio = `${fin.slice(0, 4)}-${evento.desde}`
  return dias(hoy, inicio) <= DIAS_ANTES
}

// Calendario para "Próximamente". Solo fiestas de fecha fija. Fuera a propósito, por fechas en duda
// entre fuentes (29-dic-2026): Santa María (15-mar o 15-ago) y Santa Mónica (27-ago o 4-may).
const BARRIOS = 'barrios-de-malinalco'
const CALENDARIO = [
  { dia: '01-20', nombre: 'Fiesta de San Sebastián', detalle: 'El barrio celebra a su santo patrono.', slug: BARRIOS },
  { dia: '02-10', nombre: 'Fiesta de San Guillermo', detalle: 'Portada de flores y toritos de fuego.', slug: 'fiesta-san-guillermo-malinalco' },
  { dia: '06-24', nombre: 'Fiesta de San Juan', detalle: 'El barrio más céntrico celebra a San Juan Bautista.', slug: BARRIOS },
  { dia: '06-29', nombre: 'Fiesta de San Pedro', detalle: 'Con San Juan, abre la temporada festiva del pueblo.', slug: BARRIOS },
  { dia: '08-06', nombre: 'Fiesta del Divino Salvador', detalle: 'Los ocho barrios se unen en una procesión.', slug: BARRIOS },
  { dia: '10-31', nombre: 'Día de Muertos', detalle: 'Ofrendas, veladoras y el panteón iluminado.', slug: 'dia-de-muertos-malinalco' },
  { dia: '11-11', nombre: 'Fiesta de San Martín', detalle: 'La celebra el barrio más grande y tradicional.', slug: BARRIOS },
  { dia: '11-30', nombre: 'Fiesta de San Andrés', detalle: 'El barrio celebra a su santo patrono.', slug: BARRIOS },
  { dia: '12-08', nombre: 'Fiesta de Jesús María', detalle: 'El barrio está de fiesta.', slug: BARRIOS },
  { dia: '12-12', nombre: 'Virgen de Guadalupe', detalle: 'Mañanitas a medianoche, danzas y feria.', slug: 'virgen-guadalupe-malinalco' },
  { dia: '12-16', nombre: 'Posadas y Navidad', detalle: 'Nueve noches de ponche, piñatas y villancicos.', slug: 'posadas-navidenas-malinalco' },
]

export function proximasFiestas(n, hoy = hoyEnMalinalco()) {
  return CALENDARIO
    .map((f) => ({ ...f, iso: proximaFecha(f.dia, hoy) }))
    .sort((a, b) => a.iso.localeCompare(b.iso))
    .slice(0, n)
    .map((f) => ({
      ...f,
      fecha: new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(f.iso)),
    }))
}
