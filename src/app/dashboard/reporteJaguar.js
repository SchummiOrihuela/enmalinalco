// Lo que el dueño se lleva del Ojo de Jaguar: el reporte en PDF (Ocēlōtl) y la distinción para compartir.
import { ojoJaguarSVG } from '@/app/components/OjoJaguar'
import { pesos, valorEnClaro } from '@/lib/insights'
import { filaIcono, nombreIcono } from '@/lib/iconosOro'

// Exporta el reporte COMPLETO a una ventana imprimible (PDF). Premium y sólido:
// consultor, alertas, acciones, KPIs, ROI, oportunidad, meta, recomendaciones por
// red y Fase 2 (mejor franja, geo y atribución). Nada se queda fuera.
export function exportarReporte({ negocio, tier, diagnostico, lectura, acciones, avisos, salud, tasa, ranking, roi, oportunidad, meta, recosPorRed, delMes, fase2 }) {
  const fecha = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
  const fila = (nombre, texto, lado = 30) => filaIcono(nombre, texto, { lado, sitio: window.location.origin })
  const planName = tier === 3 ? 'Ocēlōtl' : tier === 2 ? 'Cuāuhtli' : 'Malinalli'
  const escD = (t) => String(t ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))
  const diagItems = diagnostico ? (tier >= 2 ? diagnostico.items : diagnostico.items.slice(0, 1)) : []
  const sec = (t) => `<h3 style="break-after:avoid;page-break-after:avoid;display:flex;align-items:center;gap:10px;color:#9A7413;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.14em;margin:26px 0 12px"><span style="width:22px;height:2px;background:linear-gradient(90deg,#E7C86A,#B98A16);border-radius:2px"></span>${t}<span style="flex:1;height:1px;background:#E4D7B4"></span></h3>`
  // Sección: título + contenido juntos (nunca un título huérfano al pie de hoja).
  // Las largas (diagnóstico, recomendaciones, atribución) sí pueden partirse, pero
  // entre tarjetas, nunca a la mitad de una.
  const blk = (t, c, largo = false) => c ? `<section class="${largo ? 'largo' : 'junto'}">${sec(t)}${c}</section>` : ''
  const diagHtml = diagItems.length ? blk('Diagnóstico del Jaguar · lo que Google jamás te dirá', diagItems.map((d) => `<div class="item" style="border:1px solid #E4D7B4;border-left:4px solid #B98A16;border-radius:12px;padding:12px 14px;margin-bottom:8px;font-size:14px;line-height:1.5;color:#223"><span style="display:inline-block;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7A5A10;background:#F3E9CC;border-radius:6px;padding:2px 8px;margin-bottom:4px">${escD(d.tag)}</span><br><strong>${escD(d.titulo)}</strong> ${escD(d.texto)}<div style="margin-top:4px;color:#2E5A3A;font-weight:600">→ ${escD(d.accion)}</div><div style="margin-top:6px"><span style="display:inline-block;font-size:11.5px;font-weight:800;color:#1C3B28;background:#D8EEDD;border-radius:999px;padding:2px 10px">${escD(d.impacto)}</span></div></div>`).join(''), true) : ''
  const kpi = (l, v, c = '#1C3B28', pie = '') => `<div style="flex:1 1 0;min-width:0;border:1px solid #E4D7B4;border-left:4px solid #B98A16;border-radius:12px;padding:12px 14px;background:#FBF7EA"><div style="font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#8A7A4F;font-weight:700">${l}</div><div style="font-family:Georgia,serif;font-size:24px;color:${c};font-weight:700;margin-top:2px">${v}</div>${pie ? `<div style="font-size:11px;line-height:1.35;color:#6B6052;margin-top:3px">${pie}</div>` : ''}</div>`
  const kpis = [
    salud ? kpi('Salud de ficha', `${salud.score}/100`, salud.score >= 85 ? '#2E7D4F' : salud.score >= 60 ? '#B98A16' : '#BF5028') : '',
    tasa && tasa.pct !== null ? kpi('Te contactan', `${tasa.pct} de cada 100`, '#1C3B28', `en total: ${tasa.contactos} contactos de ${tasa.vistas} vistas`) : '',
    ranking ? kpi('Lugar en categoría', `#${ranking.pos} de ${ranking.n}`, '#1C3B28', 'por vistas de este mes') : '',
    delMes ? kpi('Vistas este mes', delMes.vistas, '#1C3B28', tasa ? `${tasa.vistas} en total` : '') : '',
  ].join('')
  const avisosHtml = (avisos && avisos.length)
    ? blk('Atiende esto ya', avisos.map((a) => `<div class="item" style="background:${a.tono === 'alta' ? '#FBEAE0' : '#FBF4DD'};border:1px solid ${a.tono === 'alta' ? '#E8C3AE' : '#E4D7B4'};border-radius:10px;padding:10px 14px;margin:0 0 7px;font-size:13.5px;color:#2A2016;line-height:1.5">${fila(nombreIcono(a), a.text)}</div>`).join(''))
    : ''
  const accs = (acciones || []).map((a) => `<div class="item" style="margin:0 0 10px;font-size:14px;color:#2A2016;line-height:1.5">${fila(nombreIcono(a), a.text)}</div>`).join('')
  // Contactos → posibles clientes → pesos, con la misma cuenta que el correo mensual.
  const valor = roi ? valorEnClaro(roi) : null
  const roiHtml = valor
    ? blk('Lo que va del mes puede valer en ventas',
      `<div style="background:#FBF4DD;border:1px solid #E4D7B4;border-left:4px solid #B98A16;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.6;color:#2A2016"><strong style="font-family:Georgia,serif;font-size:18px;color:#1C3B28">${valor.titulo}</strong><br>${valor.texto}<div style="margin-top:6px;font-size:12px;line-height:1.5;color:#6B6052">${valor.nota}</div></div>`)
    : ''
  const masContactos = oportunidad ? Math.round(oportunidad.noContacto * oportunidad.captura) : 0
  const masValor = masContactos > 0 ? valorEnClaro({ contactos: masContactos, ticket: oportunidad.ticket, cierre: oportunidad.cierre }) : null
  const oportHtml = masValor
    ? blk('Lo que se quedó en la mesa',
      `<div style="background:#FBEAE0;border:1px solid #E8C3AE;border-left:4px solid #BF5028;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.6;color:#2A2016">De <strong>${oportunidad.visitas} vistas</strong> este mes, <strong>${oportunidad.noContacto}</strong> no terminaron en contacto. Si ${oportunidad.capturaTexto} lo hubiera hecho, tendrías <strong>${masContactos} ${masContactos === 1 ? 'contacto' : 'contactos'} más</strong>${masValor.clientes ? `: cerca de <strong>${masValor.clientes} ${masValor.clientes === 1 ? 'cliente' : 'clientes'}</strong> y <strong>${pesos(masValor.ingreso)}</strong>` : ''}. Casi siempre se recupera con una mejor foto principal.</div>`)
    : ''
  const metaHtml = meta && meta.meta
    ? blk('Meta del mes',
      `<div style="font-size:14px;color:#2A2016">Llevas <strong>${meta.actual}</strong> de <strong>${meta.meta}</strong> contactos (<strong>${meta.pct}%</strong>).<div style="height:12px;border-radius:9999px;background:#EDE4CE;margin-top:8px;overflow:hidden"><div style="height:100%;width:${Math.max(meta.pct, 3)}%;background:linear-gradient(90deg,#F0D77A,#B98A16)"></div></div></div>`)
    : ''
  const redLabels = { instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', ficha: 'Tu ficha', contenido: 'Contenido' }
  let recosHtml = ''
  if (recosPorRed && Object.keys(recosPorRed).some((k) => recosPorRed[k]?.length)) {
    let rr = ''
    for (const red of Object.keys(recosPorRed)) {
      const items = (recosPorRed[red] || []).slice(0, 2)
      if (!items.length) continue
      rr += `<div class="item" style="margin:0 0 10px;padding:12px 14px;border:1px solid #E4D7B4;border-radius:12px;background:#FFFDF6"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#8A7A4F;font-weight:700;margin-bottom:8px">${fila(nombreIcono({ red }), redLabels[red] || red)}</div>` +
        items.map((r) => `<div style="font-size:13.5px;color:#2A2016;line-height:1.5;margin:0 0 6px;padding-left:41px">${r.text}</div>`).join('') + `</div>`
    }
    recosHtml = blk('Recomendaciones por red', rr, true)
  }
  let fase2Html = ''
  if (fase2) {
    if (fase2.heatmap && fase2.heatmap.mejorTexto) fase2Html += blk('¿A qué hora te buscan?', `<div style="font-size:14px;color:#2A2016;background:#FFFDF6;border:1px solid #E4D7B4;border-radius:12px;padding:12px 14px;line-height:1.5">${fila('hora', `Tu mejor franja: <strong>${fase2.heatmap.mejorTexto}</strong>. Publica tus promos y ten personal de más ahí.`)}</div>`)
    if (fase2.geo && fase2.geo.total > 0) fase2Html += blk('¿De dónde vienen?', fase2.geo.filas.map((g) => `<div style="display:flex;align-items:center;gap:10px;font-size:13px;color:#2A2016;margin:5px 0"><span style="width:190px">${escD(g.label)}</span><span style="flex:1;height:8px;border-radius:99px;background:#EDE4CE;overflow:hidden"><span style="display:block;height:100%;width:${Math.max(g.pct, 3)}%;background:linear-gradient(90deg,#F0D77A,#3A6B47)"></span></span><strong style="width:40px;text-align:right">${g.pct}%</strong></div>`).join(''))
    if (fase2.atribucion && fase2.atribucion.length) fase2Html += blk('De dónde llegan tus clientes', fase2.atribucion.slice(0, 8).map((a) => `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;color:#2A2016;padding:7px 0;border-bottom:1px solid #EFE6CC"><span>${fila(nombreIcono(a), `<strong>${escD(a.nombre || a.slug || a.ref)}</strong>`, 26)}</span><span style="white-space:nowrap;opacity:.8">${a.vistas} vistas · ${a.contactos} contactos</span></div>`).join(''))
  }
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Ojo de Jaguar — ${negocio || 'Mi negocio'}</title>
  <style>
    @page{size:letter;margin:0;background:#F6F0E0}
    html,body{background:#F6F0E0}
    .cuerpo{-webkit-box-decoration-break:clone;box-decoration-break:clone;padding-top:14mm!important;padding-bottom:14mm!important}
    body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    section.junto,.item,li{break-inside:avoid;page-break-inside:avoid}
    h3{break-after:avoid;page-break-after:avoid}
    p{orphans:3;widows:3}
  </style></head>
  <body style="margin:0;background:#F6F0E0;font-family:Arial,Helvetica,sans-serif;color:#2A2016">
    <div style="background:radial-gradient(520px 200px at 88% -10%,rgba(220,178,74,.32),transparent 70%),linear-gradient(160deg,#203A26 0%,#10190F 100%);padding:30px 0 26px;border-bottom:4px solid #DCB24A">
      <div style="max-width:720px;margin:0 auto;padding:0 28px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="display:flex;align-items:center;gap:8px;color:#E7C86A;font-size:11.5px;font-weight:800;letter-spacing:.16em;text-transform:uppercase">${ojoJaguarSVG(22, 'rep')} Ojo de Jaguar · En Malinalco</div>
          <div style="font-size:11px;font-weight:800;color:#1F1A12;background:linear-gradient(180deg,#F0D77A,#DCB24A);border-radius:9999px;padding:4px 12px">Plan ${planName}</div>
        </div>
        <h1 style="font-family:Georgia,serif;font-size:32px;font-weight:700;color:#F6F0E0;margin:14px 0 4px">${escD(negocio || 'Mi negocio')}</h1>
        <div style="color:rgba(246,240,224,.75);font-size:13px">Reporte de inteligencia · ${fecha}</div>
        <div style="color:#E7C86A;font-size:13px;font-style:italic;margin-top:4px">Lo que Google jamás te dirá</div>
      </div>
    </div>
    <div class="cuerpo" style="max-width:720px;margin:0 auto;padding:8px 28px 10px">
      ${avisosHtml}
      ${lectura ? blk('La lectura de tu consultor', `<div style="background:#EAF4EC;border:1px solid #CFE3D4;border-left:4px solid #3A6B47;border-radius:12px;padding:16px 18px;font-size:15px;line-height:1.6;color:#223">${lectura}<div style="margin-top:8px;font-size:12px;color:#6B6052;font-style:italic">— Tu consultor En Malinalco</div></div>`) : ''}
      ${diagHtml}
      ${blk('Tus acciones de la semana', accs)}
      ${blk('Tus números', kpis ? `<div style="display:flex;gap:10px">${kpis}</div>` : '')}
      ${roiHtml}
      ${oportHtml}
      ${metaHtml}
      ${recosHtml}
      ${fase2Html}
      <p style="margin:34px 0 0;text-align:center;color:#CFC4AC;font-size:9.5px;letter-spacing:.04em;line-height:1.6">Ingresos estimados con supuestos conservadores · geografía aproximada, sin datos personales<br><span style="letter-spacing:.18em;text-transform:uppercase;color:#C9B98F">En Malinalco</span></p>
    </div>
    <script>window.onload=function(){setTimeout(function(){window.print()},350)}</script>
  </body></html>`
  const w = window.open('', '_blank')
  if (!w) { alert('Permite las ventanas emergentes para descargar tu reporte.'); return }
  w.document.open(); w.document.write(html); w.document.close()
}

// Rango élite del badge: nunca mostramos "#7". O estás en una banda que se siente
// de élite, o mostramos pertenencia (nunca el número que duele). El ranking existe
// desde Cuāuhtli; Malinalli luce "Recomendado / verificado".
function rangoBadge({ ranking, salud, categoria }) {
  const cat = categoria || 'tu categoría'
  if (ranking && ranking.n >= 2) {
    const { pos, n } = ranking
    if (pos === 1) return { tag: `N.º 1 en ${cat}`, sub: 'El referente de Malinalco' }
    if (pos <= 3 && n >= 4) return { tag: `Top 3 en ${cat}`, sub: 'Entre los favoritos del pueblo' }
    if (pos <= 5 && n >= 6) return { tag: `Top 5 en ${cat}`, sub: 'De los mejores de Malinalco' }
    if (pos <= 10 && n >= 12) return { tag: `Top 10 en ${cat}`, sub: 'Entre los mejores de Malinalco' }
    if (n >= 8 && pos <= Math.ceil(n * 0.25)) return { tag: `Entre los mejores en ${cat}`, sub: 'Recomendado en el Pueblo Mágico' }
  }
  if (salud && salud.score >= 85) return { tag: 'Recomendado en Malinalco', sub: 'Negocio verificado del Pueblo Mágico' }
  return { tag: 'Recomendado en Malinalco', sub: 'Parte del directorio del Pueblo Mágico' }
}

// Dibuja el badge/sello (sublime, alta resolución) en el contexto, en coords
// lógicas W×H. Diseño de medallón: obsidiana + oro, el Ojo de Jaguar y serif.
function dibujarBadge(x, insights, W, H) {
  const { negocio, tasa } = insights
  const r = rangoBadge(insights)
  // Fondo obsidiana + halos arriba Y abajo (balance de composición).
  const g = x.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#203A26'); g.addColorStop(1, '#0E1A11')
  x.fillStyle = g; x.fillRect(0, 0, W, H)
  const haloT = x.createRadialGradient(W / 2, 150, 60, W / 2, 150, 760)
  haloT.addColorStop(0, 'rgba(220,178,74,0.28)'); haloT.addColorStop(1, 'rgba(220,178,74,0)')
  x.fillStyle = haloT; x.fillRect(0, 0, W, H)
  const haloB = x.createRadialGradient(W / 2, H - 150, 40, W / 2, H - 150, 640)
  haloB.addColorStop(0, 'rgba(220,178,74,0.16)'); haloB.addColorStop(1, 'rgba(220,178,74,0)')
  x.fillStyle = haloB; x.fillRect(0, 0, W, H)
  // Doble marco oro (sello).
  x.strokeStyle = 'rgba(220,178,74,0.55)'; x.lineWidth = 2.5; roundRect(x, 42, 42, W - 84, H - 84, 40); x.stroke()
  x.strokeStyle = 'rgba(220,178,74,0.20)'; x.lineWidth = 1; roundRect(x, 54, 54, W - 108, H - 108, 34); x.stroke()
  // Acentos de esquina (toque de diploma).
  const tick = (cx, cy, sx, sy) => {
    x.strokeStyle = 'rgba(220,178,74,0.6)'; x.lineWidth = 2
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 26 * sx, cy); x.moveTo(cx, cy); x.lineTo(cx, cy + 26 * sy); x.stroke()
    x.fillStyle = 'rgba(220,178,74,0.85)'; x.beginPath(); x.arc(cx, cy, 3, 0, Math.PI * 2); x.fill()
  }
  tick(86, 86, 1, 1); tick(W - 86, 86, -1, 1); tick(86, H - 86, 1, -1); tick(W - 86, H - 86, -1, -1)

  x.textAlign = 'center'; x.textBaseline = 'top'
  dibujarOjo(x, W / 2, 128, 52)
  x.fillStyle = '#DCB24A'; x.font = '700 24px Georgia, serif'
  x.fillText('OJO DE JAGUAR · EN MALINALCO', W / 2, 252)
  x.fillStyle = 'rgba(220,178,74,0.9)'; x.font = '700 20px Georgia, serif'
  x.fillText('·  D I S T I N C I Ó N  ·', W / 2, 312)

  // Bloque del logro, centrado verticalmente entre el encabezado y el fleurón.
  const fBand = '700 62px Georgia, serif', fSub = 'italic 30px Georgia, serif', fName = '600 46px Georgia, serif'
  const countLines = (text, font, maxW) => {
    x.font = font
    const words = String(text).split(' '); let line = '', n = 0
    for (const w of words) { const t = line + w + ' '; if (x.measureText(t).width > maxW && line) { n++; line = w + ' ' } else line = t }
    return n + (line ? 1 : 0)
  }
  const bl = countLines(r.tag, fBand, 860)
  const sl = countLines(r.sub, fSub, 820)
  const nl = countLines(negocio || 'Mi negocio', fName, 900)
  const hasProof = !!(tasa && (tasa.vistas || 0) >= 30)
  const total = bl * 72 + 10 + sl * 40 + 64 + nl * 56 + (hasProof ? 52 : 0)
  let y = Math.max(380, 725 - total / 2)

  // Banda (el logro).
  x.fillStyle = '#F6EED3'; x.font = fBand
  y = wrapText(x, r.tag, W / 2, y, 860, 72)
  // Subtítulo.
  x.fillStyle = 'rgba(246,240,224,0.82)'; x.font = fSub
  y = wrapText(x, r.sub, W / 2, y + 10, 820, 40)
  // Divisor.
  x.strokeStyle = 'rgba(220,178,74,0.4)'; x.lineWidth = 2
  x.beginPath(); x.moveTo(W / 2 - 110, y + 34); x.lineTo(W / 2 + 110, y + 34); x.stroke()
  // Nombre del negocio.
  x.fillStyle = '#FFFFFF'; x.font = fName
  y = wrapText(x, negocio || 'Mi negocio', W / 2, y + 64, 900, 56)
  // Línea de prueba (opcional, discreta).
  if (hasProof) {
    x.fillStyle = 'rgba(246,240,224,0.6)'; x.font = '26px Arial, sans-serif'
    x.fillText(`Visto por ${tasa.vistas.toLocaleString('es-MX')} personas en enmalinalco.com`, W / 2, y + 18)
  }

  // Fleurón de oro: puente elegante hacia el pie (llena el espacio inferior).
  const fy = H - 234
  x.strokeStyle = 'rgba(220,178,74,0.45)'; x.lineWidth = 2
  x.beginPath(); x.moveTo(W / 2 - 150, fy); x.lineTo(W / 2 - 26, fy); x.moveTo(W / 2 + 26, fy); x.lineTo(W / 2 + 150, fy); x.stroke()
  x.save(); x.translate(W / 2, fy); x.rotate(Math.PI / 4); x.fillStyle = '#DCB24A'; x.fillRect(-7, -7, 14, 14); x.restore()

  // Pie de marca.
  x.fillStyle = '#8FD3A0'; x.font = '700 36px Georgia, serif'
  x.fillText('enmalinalco.com', W / 2, H - 150)
  x.fillStyle = 'rgba(246,240,224,0.5)'; x.font = '24px Arial, sans-serif'
  x.fillText('El directorio del Pueblo Mágico', W / 2, H - 102)
}

// Genera el badge en alta resolución (4:5 @2×) y lo comparte: en celular abre el
// menú nativo (Instagram/Facebook/WhatsApp); en escritorio lo descarga como PNG.
export function compartirBadge(insights) {
  const S = 2, W = 1080, H = 1350
  const cv = document.createElement('canvas')
  cv.width = W * S; cv.height = H * S
  const x = cv.getContext('2d')
  x.scale(S, S)
  dibujarBadge(x, insights, W, H)
  const nombre = `distincion-${(insights.negocio || 'negocio').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-malinalco.png`
  const descargar = (blob) => {
    const a = document.createElement('a')
    a.download = nombre; a.href = URL.createObjectURL(blob); a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1500)
  }
  cv.toBlob(async (blob) => {
    if (!blob) return
    const file = new File([blob], nombre, { type: 'image/png' })
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Mi distinción en Malinalco',
          text: 'Encuéntranos en enmalinalco.com — el directorio del Pueblo Mágico 🐆',
        })
        return
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return // el usuario canceló
    }
    descargar(blob)
  }, 'image/png')
}
function roundRect(x, px, py, w, h, r) {
  x.beginPath(); x.moveTo(px + r, py)
  x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r)
  x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath()
}
// Dibuja el Ojo de Jaguar en canvas (para la imagen compartible).
function dibujarOjo(x, cx, cy, r) {
  const aw = r * 2.7, ah = r * 2.05
  x.save()
  // Almendra (párpados)
  x.beginPath()
  x.moveTo(cx - aw / 2, cy)
  x.quadraticCurveTo(cx, cy - ah / 2, cx + aw / 2, cy)
  x.quadraticCurveTo(cx, cy + ah / 2, cx - aw / 2, cy)
  x.closePath()
  x.fillStyle = '#08120B'; x.fill()
  x.lineWidth = Math.max(2, r * 0.13); x.strokeStyle = '#DCB24A'; x.stroke()
  // Iris encendido
  const ig = x.createRadialGradient(cx, cy - r * 0.12, r * 0.2, cx, cy, r)
  ig.addColorStop(0, '#FFF3C0'); ig.addColorStop(0.4, '#F0D77A'); ig.addColorStop(0.85, '#C79A32'); ig.addColorStop(1, '#6E4A0E')
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = ig; x.fill()
  // Fibras del iris
  x.save(); x.beginPath(); x.arc(cx, cy, r * 0.94, 0, Math.PI * 2); x.clip()
  x.strokeStyle = 'rgba(110,74,14,0.7)'; x.lineWidth = Math.max(1, r * 0.04)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke()
  }
  x.restore()
  // Aro brillante
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.lineWidth = r * 0.07; x.strokeStyle = 'rgba(255,243,192,0.8)'; x.stroke()
  // Pupila vertical
  x.beginPath(); x.ellipse(cx, cy, r * 0.25, r * 0.9, 0, 0, Math.PI * 2); x.fillStyle = '#06100A'; x.fill()
  // Destello
  x.beginPath(); x.arc(cx - r * 0.26, cy - r * 0.46, r * 0.15, 0, Math.PI * 2); x.fillStyle = '#FFFBEF'; x.fill()
  x.restore()
}
function wrapText(x, text, px, py, maxW, lh) {
  const words = String(text).split(' '); let line = '', yy = py
  for (const w of words) {
    const test = line + w + ' '
    if (x.measureText(test).width > maxW && line) { x.fillText(line.trim(), px, yy); line = w + ' '; yy += lh }
    else line = test
  }
  x.fillText(line.trim(), px, yy)
  return yy + lh
}
