// Lugares del pueblo para la capa PÚBLICA del mapa (/mapa).
//
// Regla de negocio: aquí solo van sitios públicos (arqueología, templos,
// plazas, mercado, museos). NUNCA un negocio privado: los negocios solo
// aparecen en el mapa si tienen plan activo (ver applyVisible en /mapa).
//
// Coordenadas: OpenStreetMap (ODbL), consultadas el 12-dic-2026.
// Descripciones: solo datos que ya publicamos en las historias.
export const LUGARES = [
  {
    id: 'zona-arqueologica',
    nombre: 'Zona arqueológica · Cuauhcalli',
    tipo: 'Arqueología',
    lat: 18.95333, lng: -99.50319,
    desc: 'El único templo monolítico de América, tallado en la roca del Cerro de los Ídolos. Se sube por unos 400 escalones desde el centro.',
    historia: 'zona-arqueologica-malinalco',
  },
  {
    id: 'convento',
    nombre: 'Ex convento agustino del Divino Salvador',
    tipo: 'Historia',
    lat: 18.9506, lng: -99.497,
    desc: 'Convento del siglo XVI con murales pintados por manos indígenas.',
    historia: 'convento-agustino-malinalco',
  },
  {
    id: 'jardin',
    nombre: 'Jardín principal',
    tipo: 'Pueblo',
    lat: 18.95131, lng: -99.4982,
    desc: 'El corazón del pueblo, frente a la parroquia. Ideal para empezar y terminar el día.',
    historia: 'que-hacer-malinalco',
  },
  {
    id: 'mercado',
    nombre: 'Mercado municipal',
    tipo: 'Sabores',
    lat: 18.95096, lng: -99.49815,
    desc: 'Pan, quesos, mole, artesanía y las fondas donde se come como en casa.',
    historia: 'que-hacer-malinalco',
  },
  {
    id: 'museo',
    nombre: 'Museo Universitario Dr. Luis Mario Schneider',
    tipo: 'Cultura',
    lat: 18.95143, lng: -99.50136,
    desc: 'Museo de la UAEMéx de camino a la zona arqueológica.',
    historia: null,
  },
  {
    id: 'san-juan',
    nombre: 'Capilla de San Juan',
    tipo: 'Barrio',
    lat: 18.95434, lng: -99.49593,
    desc: 'El barrio más central, al pie del Cerro de los Ídolos. Fiesta el 24 de junio.',
    historia: 'barrios-de-malinalco',
  },
  {
    id: 'santa-monica',
    nombre: 'Capilla de Santa Mónica',
    tipo: 'Barrio',
    lat: 18.95149, lng: -99.50084,
    desc: 'Mira hacia la Parroquia del Divino Salvador: madre e hijo frente a frente. Fiesta el 27 de agosto.',
    historia: 'barrios-de-malinalco',
  },
  {
    id: 'santa-maria',
    nombre: 'Capilla de Santa María',
    tipo: 'Barrio',
    lat: 18.94769, lng: -99.49853,
    desc: 'Su fachada tiene a cuatro heroínas bíblicas, una iconografía inusual. Fiesta el 15 de marzo.',
    historia: 'barrios-de-malinalco',
  },
  {
    id: 'san-martin',
    nombre: 'Capilla de San Martín',
    tipo: 'Barrio',
    lat: 18.94452, lng: -99.50153,
    desc: 'El barrio más grande y tradicional; su cúpula muestra siete serpientes que aluden al maíz.',
    historia: 'barrios-de-malinalco',
  },
  {
    id: 'caritas',
    nombre: 'Petrograbados Las Caritas',
    tipo: 'Arqueología',
    lat: 18.95168, lng: -99.48771,
    desc: 'Rostros grabados en la roca, al oriente del centro del pueblo.',
    historia: null,
  },
  {
    id: 'truchas',
    nombre: 'Rumbo a los criaderos de trucha',
    tipo: 'Naturaleza',
    lat: 18.93547, lng: -99.4971,
    desc: 'Pesca tu trucha y cómela recién hecha, con mezcal de la región.',
    historia: 'pesca-trucha-mezcal-malinalco',
  },
]
