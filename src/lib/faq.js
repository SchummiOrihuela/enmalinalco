import { slugDeCategoria } from '@/lib/categorias'
import { textoBonito } from '@/lib/texto'

// Preguntas frecuentes de cada ficha (`businesses.faq`): [{ p: pregunta, r: respuesta }].
// El tope de 10 también vive en la base (supabase/sql/businesses_faq.sql).
export const FAQ_MAX = 10
export const LARGO_PREGUNTA = 120
export const LARGO_RESPUESTA = 500

// Lo que venga de la base → lista segura de pintar. Descarta lo incompleto.
export function leerFaq(valor) {
  if (!Array.isArray(valor)) return []
  const texto = (v, max) => (typeof v === 'string' ? textoBonito(v.trim().slice(0, max)) : '')
  return valor
    .map((x) => ({ p: texto(x?.p, LARGO_PREGUNTA), r: texto(x?.r, LARGO_RESPUESTA) }))
    .filter((x) => x.p && x.r)
    .slice(0, FAQ_MAX)
}

// Sugerencias del panel: [pregunta, ejemplo de respuesta]. El ejemplo solo se ve en gris
// dentro del campo vacío; nunca se guarda como si fuera un dato del negocio.
const COMUNES = [
  ['¿Hay estacionamiento?', 'Ej. Sí, propio y sin costo, para 4 autos.'],
  ['¿Qué formas de pago aceptan?', 'Ej. Efectivo, tarjeta y transferencia.'],
  ['¿Dan factura?', 'Ej. Sí, mándanos tu constancia fiscal el mismo día.'],
]
const GIROS = {
  hospedaje: [
    ['¿Qué incluye?', 'Ej. WiFi, toallas, agua caliente y estacionamiento.'],
    ['¿El baño es privado?', 'Ej. Sí, está dentro de la habitación.'],
    ['¿Tiene cocina?', 'Ej. Sí, con estufa, refrigerador y utensilios.'],
    ['¿A qué hora es la entrada y la salida?', 'Ej. Entrada desde las 3 pm y salida a las 11 am.'],
    ['¿Aceptan mascotas?', 'Ej. Sí, una mascota pequeña por reservación.'],
    ['¿Cómo aparto mi fecha?', 'Ej. Con un anticipo del 50% por transferencia.'],
    ['¿Qué pasa si cancelo?', 'Ej. Te devolvemos el anticipo si avisas 7 días antes.'],
  ],
  comida: [
    ['¿Necesito reservar?', 'Ej. Entre semana no; en sábado sí conviene.'],
    ['¿Cuánto gasta una persona?', 'Ej. Entre $200 y $350 con bebida.'],
    ['¿Tienen opciones vegetarianas?', 'Ej. Sí, 5 platillos marcados en la carta.'],
    ['¿Aceptan mascotas?', 'Ej. Sí, en la terraza.'],
    ['¿Es buen lugar para niños?', 'Ej. Sí, hay periqueras y menú infantil.'],
  ],
  paseo: [
    ['¿Qué incluye el precio?', 'Ej. Guía, equipo y agua. No incluye comida.'],
    ['¿Cuánto dura?', 'Ej. Unas 3 horas, a paso tranquilo.'],
    ['¿Pueden ir niños?', 'Ej. Sí, desde los 6 años y con un adulto.'],
    ['¿Qué debo llevar?', 'Ej. Ropa cómoda, bloqueador y agua.'],
    ['¿Necesito reservar?', 'Ej. Sí, con un día de anticipación.'],
    ['¿Qué pasa si llueve?', 'Ej. Cambiamos la fecha sin costo.'],
  ],
  cita: [
    ['¿Necesito cita?', 'Ej. Sí, agéndala por WhatsApp el mismo día.'],
    ['¿Cuánto cuesta?', 'Ej. La consulta cuesta $300.'],
    ['¿Cuánto tarda?', 'Ej. Unos 40 minutos.'],
    ['¿Atienden urgencias?', 'Ej. Sí, llámanos antes de venir.'],
  ],
  venta: [
    ['¿Hacen envíos o entregas?', 'Ej. Sí, dentro de Malinalco sin costo.'],
    ['¿Hacen pedidos especiales?', 'Ej. Sí, con 3 días de anticipación.'],
    ['¿Hacen cotizaciones?', 'Ej. Sí, mándanos foto y medidas por WhatsApp.'],
    ['¿Aceptan cambios o devoluciones?', 'Ej. Sí, en 7 días y con tu ticket.'],
  ],
}
const TIPO = {
  hospedaje: 'hospedaje',
  restaurantes: 'comida', 'bares-y-mezcal': 'comida',
  ecoturismo: 'paseo', cultura: 'paseo', balnearios: 'paseo', 'bodas-y-eventos': 'paseo',
  salud: 'cita', 'belleza-y-bienestar': 'cita', veterinarias: 'cita',
}

export function sugerenciasFaq(categoria) {
  return [...GIROS[TIPO[slugDeCategoria(categoria || '')] || 'venta'], ...COMUNES]
}
