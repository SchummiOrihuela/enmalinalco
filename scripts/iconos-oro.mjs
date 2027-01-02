// Iconos "Noche y oro" del resumen mensual y del PDF (elegidos por Schummi, 1-ene-2027).
// Van como PNG porque Gmail y Outlook no muestran SVG. Para regenerarlos: node scripts/iconos-oro.mjs
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

const SALIDA = new URL('../public/img/iconos-oro/', import.meta.url).pathname
const LADO = 120 // se muestran a 38 px como máximo: nítidos hasta en pantallas 3x

// Trazos de 24x24. class="l" = línea, class="f" = relleno.
const TRAZOS = {
  vistas: '<path class="l" d="M1.8 12s3.7-6.6 10.2-6.6S22.2 12 22.2 12 18.5 18.6 12 18.6 1.8 12 1.8 12z"/><circle class="l" cx="12" cy="12" r="3.3"/><circle class="f" cx="12" cy="12" r="1.3"/>',
  whatsapp: '<path class="l" d="M3.2 20.8l1.5-4.7A8.7 8.7 0 1 1 8 19.4z"/><path class="f" d="M8.9 7.7c-1 .7-1.2 1.9-.8 3.1.9 2.7 2.9 4.7 5.6 5.5 1.2.4 2.4 0 3-.9.3-.5.3-1 .2-1.2l-2.3-1.2-1.1 1.1c-1.5-.6-2.6-1.7-3.2-3.1l1-1-1-2.4c-.3-.2-1-.2-1.4.1z"/>',
  telefono: '<path class="l" d="M21.5 16.9v2.7a2 2 0 0 1-2.2 2 18.8 18.8 0 0 1-8.2-2.9 18.5 18.5 0 0 1-5.7-5.7A18.8 18.8 0 0 1 2.5 4.7a2 2 0 0 1 2-2.2h2.7a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L8.3 10a15.2 15.2 0 0 0 5.7 5.7l1.1-1.1a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2.1z"/>',
  ruta: '<path class="l" d="M19.6 10c0 5.8-7.6 11.8-7.6 11.8S4.4 15.8 4.4 10a7.6 7.6 0 0 1 15.2 0z"/><circle class="f" cx="12" cy="10" r="2.7"/>',
  instagram: '<rect class="l" x="3" y="3" width="18" height="18" rx="5.2"/><circle class="l" cx="12" cy="12" r="4.2"/><circle class="f" cx="17.2" cy="6.8" r="1.2"/>',
  facebook: '<path class="f" d="M15.8 2.5h-2.6c-2.7 0-4.4 1.7-4.4 4.5v2.8H5.9v3.8h2.9v8h4v-8h3.1l.6-3.8h-3.7V7.5c0-.9.5-1.4 1.4-1.4h1.6z"/>',
  ficha: '<path class="l" d="M4 10.5V20.5h16V10.5M2.5 8.5 4.7 3.5h14.6l2.2 5a2.4 2.4 0 0 1-4.75 0 2.4 2.4 0 0 1-4.75 0 2.4 2.4 0 0 1-4.75 0 2.4 2.4 0 0 1-4.75 0zM9.5 20.5v-5.5h5v5.5"/>',
  contenido: '<path class="l" d="M3 8.5a2 2 0 0 1 2-2h2.5L9 4h6l1.5 2.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle class="l" cx="12" cy="12.8" r="3.8"/>',
  comparativa: '<path class="l" d="M3 17l5.5-5.5 4 4L21 7M15.5 6.8H21.2V12.5"/>',
  logro: '<path class="l" d="M7 3.5h10v5.5a5 5 0 0 1-10 0zM7 5.5H3.5c0 3.3 1.4 5 3.9 5.2M17 5.5h3.5c0 3.3-1.4 5-3.9 5.2M12 14v3.5M8 20.5h8M9.5 20.5c0-2 1-3 2.5-3s2.5 1 2.5 3"/>',
  baja: '<path class="l" d="M3 7l5.5 5.5 4-4L21 17M15.5 17.2H21.2V11.5"/>',
  alerta: '<path class="l" d="M12 3.2 22 20.5H2zM12 9.8v4.7"/><circle class="f" cx="12" cy="17.4" r="1.2"/>',
  hora: '<circle class="l" cx="12" cy="12" r="9"/><path class="l" d="M12 6.8V12l3.6 2.2"/>',
  buscar: '<circle class="l" cx="10.8" cy="10.8" r="7.3"/><path class="l" d="m21 21-5-5"/>',
  web: '<circle class="l" cx="12" cy="12" r="9.2"/><path class="l" d="M2.8 12h18.4M12 2.8c5 5.2 5 13.2 0 18.4-5-5.2-5-13.2 0-18.4z"/>',
  historia: '<path class="l" d="M12 6.5C10 4.7 6.8 4.2 2.8 4.5v14c4-.3 7.2.2 9.2 2 2-1.8 5.2-2.3 9.2-2v-14c-4-.3-7.2.2-9.2 2zM12 6.5v14"/>',
  evento: '<rect class="l" x="3" y="5" width="18" height="16" rx="2.5"/><path class="l" d="M3 10.2h18M8 2.8v4M16 2.8v4"/>',
  enlace: '<path class="l" d="M10 13.5a4.6 4.6 0 0 0 6.9.5l2.8-2.8a4.6 4.6 0 0 0-6.5-6.5L11.7 6.2M14 10.5a4.6 4.6 0 0 0-6.9-.5l-2.8 2.8a4.6 4.6 0 0 0 6.5 6.5l1.5-1.5"/>',
}

const svg = (trazo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${LADO}" height="${LADO}">
<style>.l{fill:none;stroke:url(#g);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.f{fill:url(#g)}</style>
<defs>
<linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBEDB8"/><stop offset=".35" stop-color="#E2B94F"/><stop offset=".6" stop-color="#B98A2B"/><stop offset=".82" stop-color="#F3DB8E"/><stop offset="1" stop-color="#A87A22"/></linearGradient>
<linearGradient id="n" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#24412F"/><stop offset=".55" stop-color="#0F1C14"/><stop offset="1" stop-color="#060B08"/></linearGradient>
<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stop-color="#FFF4CC"/><stop offset=".5" stop-color="#E7C15C"/><stop offset="1" stop-color="#C08F2E"/></linearGradient>
</defs>
<rect x="2" y="2" width="96" height="96" rx="27" fill="url(#o)"/>
<rect x="5" y="5" width="90" height="90" rx="24.5" fill="url(#n)"/>
<path d="M8 34C8 16 16 8 34 8h32c18 0 26 8 26 26-20 8-62 8-84 0z" fill="#fff" opacity=".06"/>
<g transform="translate(17 17) scale(2.75)">${trazo}</g>
</svg>`

mkdirSync(SALIDA, { recursive: true })
for (const [nombre, trazo] of Object.entries(TRAZOS)) {
  await sharp(Buffer.from(svg(trazo))).png({ compressionLevel: 9 }).toFile(`${SALIDA}${nombre}.png`)
}
console.log(Object.keys(TRAZOS).length, 'iconos en', SALIDA)
