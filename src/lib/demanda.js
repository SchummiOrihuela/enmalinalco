// Demanda por giro: lo que la gente tecleó de verdad en Google (y Bing) y en
// cuyos resultados salió enmalinalco.com. Alimenta la ventana DemandaGiro.js.
//
// FOTO FIJA, no en vivo: se actualiza a mano junto con el Dashboard Mensual.
// Receta y reglas en docs/demanda-por-giro.md. Nunca inventar ni redondear hacia arriba.
//
// - `total`: apariciones en Google de las páginas de ese giro (NO son personas).
// - `dias`: total por día, de `desde` a `hasta` (empieza en domingo, 4 semanas).
// - `horas`: por hora de Malinalco (0–23), solo del rango `horasDesde`–`horasHasta`.
// - `frases`: [frase, veces]. Google oculta las poco comunes: suman menos que `total`.
//   Sin nombres de negocios ajenos.
// - `tecleos`: [AAAA-MM-DD, hora, frase]: búsquedas reales con su día y hora.
export const PERIODO = {
  desde: '2026-11-29',
  hasta: '2026-12-26',
  horasDesde: '2026-12-20',
  horasHasta: '2026-12-27',
}

export const PUEBLO = {
  total: 6512,
  bing: 341,
  dias: [213, 178, 217, 191, 224, 265, 243, 334, 245, 320, 326, 226, 191, 198, 336, 203, 240, 163, 160, 160, 180, 226, 178, 158, 187, 204, 348, 398],
  horas: [53, 36, 12, 17, 11, 17, 23, 48, 92, 101, 147, 155, 167, 159, 136, 102, 86, 132, 115, 84, 94, 113, 118, 74],
  // Qué piensa hacer la gente: apariciones de las páginas de cada tema.
  frases: [
    ['Cómo llegar y mapa', 1290],
    ['Albercas y palapas', 1182],
    ['Pirámide, convento y museos', 775],
    ['Ir también a Chalma', 588],
    ['Dónde comer', 502],
    ['Qué hacer y paseos', 375],
  ],
  tecleos: [
    ['2026-12-27', 9, 'lugares para desayunar en malinalco'],
    ['2026-12-27', 13, 'que hacer en malinalco con niños'],
    ['2026-12-27', 16, 'donde comer rico y barato en malinalco'],
    ['2026-12-26', 18, 'balnearios en malinalco'],
    ['2026-12-28', 0, 'hospedaje malinalco'],
    ['2026-12-26', 11, 'como llegar a malinalco desde cdmx'],
  ],
  tecleosBing: ['cena navidad en malinalco', 'malinalco fiestas fin de año', 'donde hospedarse en malinalco'],
}

export const GIROS = {
  balnearios: {
    nombre: 'Albercas y Palapas',
    total: 1182,
    dias: [38, 20, 25, 25, 28, 36, 43, 56, 21, 44, 35, 36, 28, 39, 40, 39, 43, 27, 25, 29, 36, 52, 49, 30, 42, 50, 124, 122],
    horas: [9, 8, 0, 6, 1, 4, 1, 8, 19, 25, 34, 49, 66, 51, 41, 28, 21, 36, 24, 14, 29, 39, 29, 25],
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
    nota: 'Al menos 111 eran de aguas termales, que en Malinalco no hay.',
  },
  restaurantes: {
    total: 502,
    dias: [21, 8, 19, 7, 13, 23, 38, 36, 19, 17, 15, 11, 15, 20, 24, 6, 12, 8, 10, 25, 12, 31, 11, 14, 16, 23, 13, 35],
    horas: [10, 5, 2, 3, 4, 1, 2, 1, 9, 15, 24, 20, 14, 12, 9, 8, 3, 7, 7, 6, 2, 10, 4, 6],
    frases: [
      ['restaurantes en malinalco', 29],
      ['donde desayunar en malinalco', 24],
      ['donde comer rico y barato en malinalco', 11],
      ['lugares para desayunar en malinalco', 11],
    ],
    tecleos: [
      ['2026-12-27', 9, 'lugares para desayunar en malinalco'],
      ['2026-12-27', 16, 'donde comer rico y barato en malinalco'],
      ['2026-12-28', 12, 'donde desayunar en malinalco'],
      ['2026-12-27', 15, 'restaurantes en malinalco'],
      ['2026-12-25', 22, 'dónde desayunar cerca de mí'],
    ],
  },
  ecoturismo: {
    total: 375,
    dias: [10, 12, 13, 17, 11, 17, 10, 16, 18, 21, 15, 10, 11, 16, 16, 10, 13, 11, 8, 15, 13, 10, 5, 4, 4, 12, 16, 41],
    horas: [1, 3, 0, 0, 2, 4, 2, 8, 5, 5, 4, 6, 12, 13, 6, 7, 7, 8, 8, 5, 4, 5, 13, 4],
    frases: [
      ['qué hacer en malinalco', 24],
      ['lugares para visitar en malinalco', 10],
      ['que hacer en malinalco con niños', 7],
      ['temazcal malinalco', 3],
    ],
    tecleos: [
      ['2026-12-28', 13, 'que hacer en malinalco con niños'],
      ['2026-12-27', 22, 'que hacer en malinalco'],
      ['2026-12-26', 22, 'atracciones en malinalco'],
      ['2026-12-27', 8, 'que visitar en malinalco'],
      ['2026-12-22', 22, 'temazcal malinalco'],
    ],
  },
  cultura: {
    total: 775,
    dias: [24, 13, 22, 18, 18, 22, 31, 41, 32, 27, 43, 30, 20, 30, 37, 25, 8, 14, 17, 12, 24, 25, 30, 22, 28, 30, 56, 76],
    horas: [7, 3, 3, 3, 2, 0, 6, 9, 12, 20, 22, 25, 24, 33, 18, 20, 15, 24, 18, 13, 13, 20, 18, 11],
    frases: [
      ['zona arqueológica de malinalco', 35],
      ['cerro de los idolos malinalco', 9],
      ['ruinas de malinalco', 6],
      ['convento de malinalco', 4],
    ],
    tecleos: [
      ['2026-12-27', 12, 'zona arqueológica de malinalco'],
      ['2026-12-26', 14, 'fotos de zona arqueológica malinalco'],
      ['2026-12-26', 18, 'ruinas de malinalco'],
      ['2026-12-23', 17, 'museo malinalco'],
    ],
  },
}
