// Demanda por grupo: lo que la gente tecleó de verdad en Google y cuántas veces
// salimos. Alimenta la ventana DemandaGiro.js y los botones de la portada.
//
// FOTO FIJA, no en vivo: receta y reglas en docs/demanda-por-giro.md.
// CADA GRUPO TRAE SOLO LO SUYO: nunca rellenar con el total del pueblo ni inventar.
//
// - `cats`: slugs del directorio que caen en el grupo (para contar negocios y para /?giro=).
// - `total`: apariciones en Google de las páginas del grupo, 4 semanas (NO son personas).
// - `dias`: total por día, de `desde` a `hasta` (empieza en domingo).
// - `horas`: por hora de Malinalco (0–23), solo del rango `horasDesde`–`horasHasta`.
// - `pico`: las 4 horas seguidas más fuertes de la última semana: [fecha, hora inicial, veces].
// - `frases`: [frase, veces], juntando variantes. Sin nombres de negocios ajenos.
// - `tecleos`: [AAAA-MM-DD, hora, frase]: búsquedas reales con su día y hora.
// - `google`: frases que Google autocompleta (consultadas en `sugeridas`). NO traen cantidad.
// - `bing`: apariciones en Bing, mismas 4 semanas. `chatgpt`: visitas desde `iaDesde` (GA4).
export const PERIODO = {
  desde: '2026-11-29',
  hasta: '2026-12-26',
  horasDesde: '2026-12-20',
  horasHasta: '2026-12-27',
  sugeridas: '2026-12-28',
  iaDesde: '2026-08-01',
  iaHasta: '2026-12-28',
}

export const GRUPOS = [
  {
    slug: 'balnearios',
    cats: ['balnearios'],
    nombre: 'Albercas y Palapas',
    total: 1182,
    bing: 5,
    chatgpt: 0,
    dias: [38, 20, 25, 25, 28, 36, 43, 56, 21, 44, 35, 36, 28, 39, 40, 39, 43, 27, 25, 29, 36, 52, 49, 30, 42, 50, 124, 122],
    horas: [9, 8, 0, 6, 1, 4, 1, 8, 19, 25, 34, 49, 66, 51, 41, 28, 21, 36, 24, 14, 29, 39, 29, 25],
    pico: ['2026-12-25', 11, 53],
    frases: [
      ['balnearios en malinalco', 191],
      ['albercas malinalco', 103],
      ['balnearios malinalco precios', 11],
      ['balnearios cerca de mi', 2],
    ],
    tecleos: [
      ['2026-12-26', 18, 'balnearios en malinalco'],
      ['2026-12-27', 13, 'balnearios malinalco precios'],
      ['2026-12-25', 21, 'albercas malinalco'],
      ['2026-12-28', 14, 'balnearios malinalco'],
      ['2026-12-27', 11, 'hay balnearios'],
      ['2026-12-26', 7, 'albercas en malinalco'],
    ],
    google: ['albercas malinalco precio', 'malinalco albercas inflables', 'balneario malinalco chalma'],
    nota: 'Al menos 111 eran de aguas termales, que en Malinalco no hay.',
  },
  {
    slug: 'hospedaje',
    cats: ['hospedaje'],
    nombre: 'Hospedaje',
    total: 187,
    // Medido en la página propia de un hospedaje del pueblo (canteraycalma.com, de Schummi),
    // solo búsquedas de dónde dormir. La de En Malinalco apenas salió 78 veces.
    ajeno: 'salió en Google la página de un hospedaje de Malinalco cuando alguien buscó dónde dormir.',
    propio: 78,
    bing: 2,
    chatgpt: 0,
    dias: [7, 11, 13, 4, 4, 14, 5, 6, 20, 13, 6, 3, 1, 6, 10, 12, 9, 3, 3, 3, 7, 4, 5, 6, 4, 3, 2, 3],
    frases: [
      ['hospedaje en malinalco', 60],
      ['hoteles baratos en malinalco', 35],
      ['otros alojamientos en malinalco', 28],
      ['donde hospedarse en malinalco', 16],
      ['mejores hoteles en malinalco', 14],
    ],
    tecleos: [
      ['2026-12-28', 10, 'mejores hoteles en malinalco'],
      ['2026-12-28', 9, 'hospedaje malinalco'],
      ['2026-12-23', 19, 'alojamiento en malinalco'],
      ['2026-12-27', 15, 'malinalco cabañas con alberca'],
      ['2026-12-22', 23, 'otros alojamientos en malinalco'],
    ],
    google: [
      'hoteles malinalco con alberca', 'hotel malinalco con jacuzzi', 'hoteles malinalco pet friendly', 'hoteles malinalco economicos', 'hoteles malinalco todo incluido',
      'cabañas en malinalco con alberca privada', 'cabañas malinalco con jacuzzi', 'airbnb malinalco con alberca', 'casas en renta malinalco fin de semana', 'glamping malinalco precios',
    ],
    nota: 'El 187 cuenta frases como hotel, hospedaje, alojamiento o airbnb en el sitio de un solo hospedaje, que sale en promedio en el lugar 19: la búsqueda total es mayor y no la conocemos.',
  },
  {
    slug: 'comida',
    cats: ['restaurantes', 'bares-y-mezcal'],
    nombre: 'Restaurantes y bares',
    total: 508,
    bing: 1,
    chatgpt: 0,
    dias: [21, 8, 19, 7, 13, 23, 38, 36, 19, 17, 17, 11, 15, 20, 24, 6, 12, 8, 11, 25, 13, 32, 11, 14, 17, 23, 13, 35],
    horas: [10, 5, 2, 3, 4, 1, 2, 1, 9, 15, 24, 21, 14, 12, 10, 8, 3, 7, 8, 6, 2, 10, 4, 6],
    pico: ['2026-12-20', 9, 20],
    frases: [
      ['restaurantes en malinalco', 29],
      ['donde desayunar en malinalco', 24],
      ['donde comer rico y barato en malinalco', 11],
      ['lugares para desayunar en malinalco', 11],
    ],
    tecleos: [
      ['2026-12-27', 9, 'lugares para desayunar en malinalco'],
      ['2026-12-27', 21, 'donde comer rico y barato en malinalco'],
      ['2026-12-28', 12, 'donde desayunar en malinalco'],
      ['2026-12-27', 15, 'restaurantes en malinalco'],
      ['2026-12-23', 11, 'vida nocturna'],
    ],
    google: ['restaurantes malinalco abierto ahora', 'restaurantes malinalco con alberca', 'restaurantes malinalco pet friendly', 'cafeteria malinalco', 'pizza malinalco', 'bares en malinalco'],
  },
  {
    slug: 'experiencias',
    cats: ['ecoturismo'],
    nombre: 'Experiencias',
    total: 507,
    bing: 44,
    chatgpt: 2,
    dias: [18, 16, 21, 24, 16, 27, 13, 24, 24, 24, 21, 12, 13, 22, 20, 14, 15, 18, 11, 20, 15, 16, 5, 6, 7, 18, 21, 46],
    horas: [4, 3, 0, 0, 2, 4, 3, 8, 9, 6, 8, 7, 13, 16, 7, 9, 9, 11, 11, 7, 6, 5, 14, 5],
    pico: ['2026-12-26', 16, 12],
    frases: [
      ['qué hacer en malinalco', 24],
      ['lugares para visitar en malinalco', 10],
      ['que hacer en malinalco con niños', 7],
      ['temazcal malinalco', 3],
    ],
    tecleos: [
      ['2026-12-28', 13, 'que hacer en malinalco con niños'],
      ['2026-12-27', 22, 'que hacer en malinalco'],
      ['2026-12-27', 22, 'atracciones en malinalco'],
      ['2026-12-28', 9, 'que visitar en malinalco'],
      ['2026-12-22', 22, 'temazcal malinalco'],
    ],
    google: ['tours a malinalco desde cdmx', 'renta de cuatrimotos malinalco', 'parapente malinalco precio', 'senderismo malinalco', 'truchas malinalco precio', 'que hacer en malinalco en pareja'],
  },
  {
    slug: 'cultura',
    cats: ['cultura'],
    nombre: 'Cultura y eventos',
    total: 1162,
    bing: 21,
    chatgpt: 2,
    dias: [32, 27, 37, 35, 34, 47, 39, 61, 40, 41, 57, 41, 33, 37, 50, 36, 19, 30, 32, 21, 42, 35, 39, 48, 47, 39, 74, 89],
    horas: [13, 8, 5, 3, 3, 0, 8, 11, 15, 24, 27, 35, 32, 35, 26, 23, 20, 26, 28, 18, 19, 32, 31, 15],
    pico: ['2026-12-26', 11, 28],
    frases: [
      ['zona arqueológica de malinalco', 35],
      ['cerro de los idolos malinalco', 9],
      ['malinalco dia de muertos', 8],
      ['malinalco en navidad', 7],
      ['convento de malinalco', 4],
    ],
    tecleos: [
      ['2026-12-27', 12, 'zona arqueológica de malinalco'],
      ['2026-12-26', 20, 'malinalco en navidad'],
      ['2026-12-23', 21, 'eventos locales gratuitos esta semana'],
      ['2026-12-26', 18, 'ruinas de malinalco'],
      ['2026-12-23', 17, 'museo malinalco'],
    ],
    google: ['zona arqueologica malinalco costo entrada', 'zona arqueológica malinalco horario', 'malinalco museo vivo', 'ex convento malinalco', 'artesanias malinalco'],
  },
  {
    slug: 'mezcal',
    cats: ['bares-y-mezcal'],
    nombre: 'Mezcal',
    chatgpt: 0,
    google: ['mezcal malinalco', 'mezcal artesanal malinalco', 'tour mezcal malinalco', 'ruta mezcal malinalco', 'mezcaleria malinalco', 'fabrica de mezcal malinalco', 'feria del mezcal malinalco 2026', 'pulqueria malinalco'],
  },
  {
    slug: 'salud',
    cats: ['salud'],
    nombre: 'Salud',
    total: 37,
    bing: 0,
    chatgpt: 0,
    google: ['farmacia malinalco', 'pediatra malinalco', 'dentista malinalco', 'doctor malinalco', 'ginecologo malinalco', 'laboratorio malinalco', 'hospital general malinalco', 'clinica malinalco'],
  },
]

// Con menos apariciones que estas no hay gráficas ni cuenta del 1%: sería ruido.
export const MINIMO = 100

// Acepta el slug del grupo o el de una categoría del directorio (enlaces /?giro=).
export const grupoDe = (slug) => GRUPOS.find((g) => g.slug === slug) || GRUPOS.find((g) => g.cats.includes(slug))
