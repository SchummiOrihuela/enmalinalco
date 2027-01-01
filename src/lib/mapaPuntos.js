// Lógica pura del mapa (/mapa): filtros, buscador, distancias y agrupación de puntos.
import { buscarCategoria, normaliza } from './categorias'

// Filtro al que pertenece cada categoría de negocio; lo que no está aquí es "servicios".
const FILTRO_DE_CATEGORIA = {
  restaurantes: 'comer',
  'bares-y-mezcal': 'comer',
  'mercado-y-alimentos': 'comer',
  hospedaje: 'dormir',
  balnearios: 'naturaleza',
  ecoturismo: 'naturaleza',
  cultura: 'pueblo',
}
const filtroDeCategoria = (slug) => FILTRO_DE_CATEGORIA[slug] || 'servicios'

// Lugares donde también se come.
const LUGAR_COMER = new Set(['mercado', 'truchas'])

export function filtrosDe(p) {
  const f = ['todo']
  if (p.negocio) {
    f.push(filtroDeCategoria(p.categorySlug))
    if (p.estado?.open) f.push('abierto')
  } else {
    f.push(p.grupo)
    if (LUGAR_COMER.has(p.id)) f.push('comer')
  }
  return f
}

export const FILTROS = [
  { id: 'todo', nombre: 'Todo' },
  { id: 'abierto', nombre: 'Abierto ahora' },
  { id: 'comer', nombre: 'Comer' },
  { id: 'dormir', nombre: 'Dormir' },
  { id: 'arqueologia', nombre: 'Arqueología' },
  { id: 'templos', nombre: 'Templos' },
  { id: 'naturaleza', nombre: 'Naturaleza' },
  { id: 'pueblo', nombre: 'Pueblo' },
  { id: 'servicios', nombre: 'Servicios' },
]

export function iconoDe(p) {
  if (!p.negocio) return p.grupo
  const f = filtroDeCategoria(p.categorySlug)
  if (f !== 'servicios') return f
  if (p.categorySlug === 'salud') return 'salud'
  return 'servicios'
}

// Busca en lugares y negocios. Nunca regresa vacío: sin coincidencias devuelve todo con `sinExacto`.
export function buscarPuntos(puntos, texto) {
  const q = normaliza(texto)
  if (!q) return { lista: puntos, sinExacto: false }
  const palabras = q.split(' ').filter((w) => w.length > 2)
  // Al inicio de palabra: "cerro" no debe traer "encerró", pero "truch" sí trae "trucha".
  const tiene = (p, w) => ` ${p.texto}`.includes(` ${w}`)
  const exactos = puntos.filter((p) => tiene(p, q))
  const ids = new Set(exactos.map((p) => p.id))
  let extra = []
  // Con 3 letras o menos la categoría adivina demasiado ("ba" → Bares).
  const cat = q.length > 3 ? buscarCategoria(q) : null
  if (cat) {
    // "comida" también trae el mercado y las truchas; en lo demás, solo la categoría exacta.
    const f = filtroDeCategoria(cat.slug)
    extra = puntos.filter((p) => !ids.has(p.id) && (p.categorySlug === cat.slug || (f === 'comer' && filtrosDe(p).includes(f))))
  }
  let lista = [...exactos, ...extra]
  if (!lista.length && palabras.length > 1) lista = puntos.filter((p) => palabras.some((w) => tiene(p, w)))
  return lista.length ? { lista, sinExacto: false } : { lista: puntos, sinExacto: true }
}

// Metros en línea recta (a esta escala basta la aproximación plana).
export function metros(a, b) {
  const dLat = (a.lat - b.lat) * 110650
  const dLng = (a.lng - b.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180)
  return Math.hypot(dLat, dLng)
}
export function fmtMetros(m) {
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`
  return `${(m / 1000).toFixed(1)} km`
}

// Junta los puntos que quedarían encimados en pantalla (menos de `radio` px).
// `xy` ya viene en pixeles; el primero de la lista da el ancla del grupo.
export function agrupar(puntos, radio = 34) {
  const grupos = []
  for (const p of puntos) {
    const g = grupos.find((x) => Math.hypot(x.x - p.x, x.y - p.y) < radio)
    if (g) g.items.push(p)
    else grupos.push({ x: p.x, y: p.y, items: [p] })
  }
  return grupos
}

// Qué nombres caben sin tapar puntos ni otros nombres. Devuelve los índices de grupo con etiqueta.
export function etiquetasQueCaben(grupos) {
  const cajas = grupos.map((g) => ({ x1: g.x - 18, x2: g.x + 18, y1: g.y - 20, y2: g.y + 18 }))
  const choca = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1
  const con = new Set()
  grupos.forEach((g, i) => {
    if (g.items.length > 1) return
    const w = g.items[0].corto.length * 6.4 + 8
    const caja = { x1: g.x - w / 2, x2: g.x + w / 2, y1: g.y + 20, y2: g.y + 35 }
    if (cajas.some((c) => choca(c, caja))) return
    cajas.push(caja)
    con.add(i)
  })
  return con
}
