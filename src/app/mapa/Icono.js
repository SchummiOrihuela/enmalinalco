// Trazos del mapa. Los usa React (<Icono/>) y Leaflet (svgIcono, como texto).
const TRAZOS = {
  todo: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  abierto: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  comer: '<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 14V3c-3 1-4 4-4 7v4zM19 14v7"/>',
  dormir: '<path d="M3 19V7M3 14h18v5M21 14v-1a3 3 0 0 0-3-3h-7v4"/><circle cx="7" cy="11" r="1.8"/>',
  arqueologia: '<path d="M3 20h18M5 20v-4h14v4M8 16v-4h8v4M10 12V8h4v4"/>',
  templos: '<path d="M12 2v6M9.5 4.5h5M6 21V12l6-4 6 4v9zM10 21v-4a2 2 0 0 1 4 0v4"/>',
  naturaleza: '<path d="m8 4 4 8 4-4 6 12H2z"/>',
  pueblo: '<path d="M4 10h16l-1.5-5h-13zM5 10v10h14V10M10 20v-5h4v5"/>',
  servicios: '<path d="M6 3 3 7v13h18V7l-3-4zM3 7h18M16 11a4 4 0 0 1-8 0"/>',
  salud: '<path d="M22 12h-4l-3 8L9 4l-3 8H2"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  yo: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
  atras: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
  ruta: '<path d="m3 11 18-8-8 18-2-8z"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  mapa: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
}
export const svgIcono = (n, s = 18, w = 1.9) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[n] || TRAZOS.todo}</svg>`

export default function Icono({ n, s = 18, w = 1.9 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: TRAZOS[n] || TRAZOS.todo }} />
  )
}
