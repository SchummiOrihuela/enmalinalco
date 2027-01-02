// Envío de correos transaccionales con Resend.
// Requiere la variable de entorno RESEND_API_KEY y el dominio enmalinalco.com
// verificado en Resend (registros SPF/DKIM).
import { Resend } from "resend";
import { readFileSync } from "fs";
import path from "path";
import { PLANS, DEFAULT_PLAN, FOUNDERS } from "./plans";
import { mesCerrado } from "./insights";
import { filaIcono, nombreIcono } from "./iconosOro";

// Remitente: debe pertenecer a un dominio verificado en Resend.
const FROM = "Emmanuel de enMalinalco <hola@enmalinalco.com>";
const DASHBOARD_URL = "https://enmalinalco.com/dashboard";

// Lee una plantilla de supabase/email-templates/ una sola vez por llamada.
function leerPlantilla(nombreArchivo) {
  return readFileSync(
    path.join(process.cwd(), "supabase/email-templates", nombreArchivo),
    "utf8"
  );
}

// Precio promocional del Programa Fundadores (descuento los primeros meses).
function precioPromo(plan) {
  const factor = (100 - FOUNDERS.descuento) / 100;
  const promo = Math.round(plan.price * factor);
  return `$${promo}/mes los primeros ${FOUNDERS.mesesDescuento} meses`;
}

// Envía el correo de bienvenida cuando un negocio se registra y activa su plan.
// Devuelve el resultado de Resend; lanza si falla el envío.
export async function enviarBienvenida({ email, negocio, tier }) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Falta RESEND_API_KEY");
  }
  if (!email) {
    throw new Error("Falta el email del destinatario");
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const plan = PLANS[tier] || PLANS[DEFAULT_PLAN];
  const nombre = negocio?.trim() || "¡hola!";

  const html = leerPlantilla("welcome-plan.html")
    .replaceAll("{{NEGOCIO}}", nombre)
    .replaceAll("{{PLAN}}", plan.name)
    .replaceAll("{{PRECIO_PROMO}}", precioPromo(plan))
    .replaceAll("{{DASHBOARD_URL}}", DASHBOARD_URL);

  return resend.emails.send({
    from: FROM,
    to: email,
    subject: `${nombre !== "¡hola!" ? nombre + ", " : ""}ya eres parte del pueblo digital 🌿`,
    html,
  });
}

// ── Invitación: Programa Fundadores (reclutamiento de negocios) ───────
// Envía el correo de invitación a un prospecto para que sume su negocio al
// directorio. Devuelve el resultado de Resend; lanza si falla el envío.
// data: { negocio, contacto?, personalizado?, cupos?, url? }
// Devuelve { html, subject, nombreNegocio } listos para enviar o previsualizar.
export function renderInvitacion({ negocio, contacto, personalizado, cupos, url }) {
  const nombreNegocio = negocio?.trim() || "tu negocio";
  const saludo = contacto?.trim() || "¡Hola!";
  const frase =
    personalizado?.trim() ||
    "Conozco tu negocio y sé que tiene mucho que presumir.";
  const cuposTexto = cupos?.trim() || "Los lugares son limitados";
  const destino = url?.trim() || "https://enmalinalco.com/#negocios";

  const html = leerPlantilla("invitacion-fundadores.html")
    .replaceAll("{{CONTACTO}}", saludo)
    .replaceAll("{{NEGOCIO}}", nombreNegocio)
    .replaceAll("{{PERSONALIZADO}}", frase)
    .replaceAll("{{CUPOS}}", cuposTexto)
    .replaceAll("{{URL}}", destino);

  const subject = `${nombreNegocio}, aquí te buscan quienes vienen a Malinalco 🌿`;
  return { html, subject, nombreNegocio };
}

// data: { email, negocio, contacto?, personalizado?, cupos?, url? }
export async function enviarInvitacion({
  email,
  negocio,
  contacto,
  personalizado,
  cupos,
  url,
}) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Falta RESEND_API_KEY");
  }
  if (!email) {
    throw new Error("Falta el email del destinatario");
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const { html, subject } = renderInvitacion({ negocio, contacto, personalizado, cupos, url });

  return resend.emails.send({
    from: FROM,
    to: email,
    subject,
    html,
    replyTo: "hola@enmalinalco.com",
  });
}

// ── Reporte mensual (beneficio Ocēlōtl) ──────────────────────────────
// Construye el HTML del reporte con los números del mes y lo envía.
// stats: { vistas, contactos:[{label,total,mes}], valor, comparativa?:string }
// Dos columnas con nombre: el mes (grande) y el acumulado (chico). Nunca un número sin decir de cuándo es.
function filaStat(icono, label, total, mes) {
  const n = (x) => Number(x || 0).toLocaleString("es-MX")
  const td = "padding:10px 0;border-bottom:1px solid #EFE7D0;"
  return `<tr>
    <td style="${td}color:#4A4034;font-size:15px;line-height:1.35">${filaIcono(icono, label)}</td>
    <td style="${td}text-align:right;color:#1C3B28;font-size:20px;font-weight:700;width:84px">${n(mes)}</td>
    <td style="${td}text-align:right;color:#6B6052;font-size:14px;width:84px">${n(total)}</td>
  </tr>`
}

// Arma el correo sin enviarlo (sirve también para previsualizarlo).
export function renderReporteMensual({ negocio, stats }) {
  const nombre = negocio?.trim() || "tu negocio"
  // Sale el día 1: los números son del mes que acaba de cerrar (hora de México).
  const { mes: nombreMes, largo: mesNombre, sigue } = mesCerrado()
  const th = "padding:0 0 6px;border-bottom:2px solid #DCB24A;color:#6B6052;font-size:12px;font-weight:700;text-align:right;vertical-align:bottom;"

  const filas = (stats.contactos || []).map((c) => filaStat(c.icono, c.label, c.total, c.mes)).join("")
  const comparativa = stats.comparativa
    ? `<div style="margin:18px 0 0;padding:14px 16px;background:#F0F5F1;border:1px solid #CFE3D4;border-radius:10px;color:#2A2016;font-size:14px;line-height:1.5">${filaIcono("comparativa", stats.comparativa)}</div>`
    : ""

  // Contactos → posibles clientes → pesos (valorEnClaro en insights.js). Sin comparar con el precio del plan.
  const valor = stats.valor
    ? `<div style="margin:18px 0 0;padding:16px 18px;background:#EAF4EC;border:1px solid #CFE3D4;border-radius:10px">
        <p style="margin:0 0 6px;color:#2E6B40;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">Lo que ${nombreMes} puede valer en ventas</p>
        <p style="margin:0;color:#1C3B28;font-size:21px;line-height:1.3;font-weight:700;font-family:Georgia,serif">${stats.valor.titulo}</p>
        <p style="margin:8px 0 0;color:#2A2016;font-size:14px;line-height:1.5">${stats.valor.texto}</p>
        <p style="margin:8px 0 0;color:#6B6052;font-size:12px;line-height:1.5">${stats.valor.nota}</p>
      </div>`
    : ""

  // Recomendaciones del mes (motor Fase 1).
  const recos = Array.isArray(stats.recomendaciones) && stats.recomendaciones.length
    ? `<div style="margin:18px 0 0;padding:16px 18px;background:#FBF7EC;border:1px solid #EFE2C2;border-radius:10px">
        <p style="margin:0 0 8px;color:#B0863A;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">Qué hacer en ${sigue}</p>
        ${stats.recomendaciones.map((r) => `<div style="margin:0 0 14px;color:#2A2016;font-size:14px;line-height:1.5">${filaIcono(nombreIcono(r), r.text, { arriba: true })}</div>`).join("")}
      </div>`
    : ""

  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]))
  // Logros: lo que mejoró gracias a los consejos del Jaguar.
  const logros = Array.isArray(stats.logros) && stats.logros.length
    ? `<div style="margin:18px 0 0;padding:16px 18px;background:#EAF4EC;border:1px solid #9FCFAD;border-radius:12px">
        <div style="margin:0 0 10px;color:#2E6B40;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">${filaIcono("logro", "Lo que ya lograste")}</div>
        ${stats.logros.map((l) => `<p style="margin:0 0 6px;color:#1C3B28;font-size:14px;line-height:1.5">✓ ${esc(l)}</p>`).join("")}
      </div>`
    : ""
  // Diagnóstico del Jaguar: problema → acción → impacto, con la publicación lista.
  const diag = Array.isArray(stats.diagnostico) && stats.diagnostico.length
    ? `<div style="margin:18px 0 0;border-radius:14px;overflow:hidden;border:1px solid #DCB24A">
        <div style="height:4px;background:linear-gradient(90deg,#E7C86A,#DCB24A,#E7C86A)"></div>
        <div style="padding:16px 18px;background:#1C2E20">
          <p style="margin:0 0 2px;color:#E7C86A;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase">Diagnóstico del Jaguar</p>
          <p style="margin:0 0 10px;color:#F6E7B0;font-family:Georgia,serif;font-size:20px;font-weight:700">Lo que Google jamás te dirá</p>
          ${stats.diagnostico.map((d) => `<div style="border-top:1px solid rgba(220,178,74,.25);padding:12px 0">
            <span style="display:inline-block;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#E7C86A;border:1px solid rgba(220,178,74,.5);border-radius:6px;padding:2px 8px">${esc(d.tag)}</span>
            <p style="margin:6px 0 0;color:#F3EEE2;font-size:14px;line-height:1.5"><strong style="color:#F6E7B0">${esc(d.titulo)}</strong> ${esc(d.texto)}</p>
            <p style="margin:4px 0 0;color:#CFE9D5;font-size:14px;font-weight:700;line-height:1.5">→ ${esc(d.accion)}</p>
            <p style="margin:6px 0 0"><span style="display:inline-block;background:#8FD3A0;color:#1F1A12;font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px">${esc(d.impacto)}</span></p>
            ${d.post ? `<div style="margin:8px 0 0;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.25);color:#E9E2D2;font-size:13px;line-height:1.5;white-space:pre-wrap"><span style="color:#E7C86A;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">Tu publicación, lista para copiar</span><br>${esc(d.post)}</div>` : ""}
          </div>`).join("")}
        </div>
      </div>`
    : ""

  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#F6F0E0;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:28px 22px">
    <p style="color:#B0863A;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px">Reporte mensual · En Malinalco</p>
    <h1 style="font-family:Georgia,serif;font-size:26px;color:#1C3B28;margin:0 0 4px">${nombre}</h1>
    <p style="color:#6B6052;font-size:14px;margin:0 0 20px">Tus números de ${mesNombre}</p>
    <table style="width:100%;border-collapse:collapse">
      <tr>
        <th style="${th}text-align:left">Lo que pasó en tu ficha</th>
        <th style="${th}color:#1C3B28">En ${nombreMes}</th>
        <th style="${th}">Total desde que abriste</th>
      </tr>
      ${filaStat("vistas", "Vieron tu ficha", stats.vistas.total, stats.vistas.mes)}
      ${filas}
    </table>
    <p style="margin:8px 0 0;color:#6B6052;font-size:12px;line-height:1.5">Contamos veces, no personas: alguien puede ver tu ficha dos veces. Tocar WhatsApp abre el chat, pero no siempre envían el mensaje.</p>
    ${valor}
    ${comparativa}
    ${logros}
    ${diag}
    ${recos}
    <p style="margin:22px 0 0;color:#4A4034;font-size:14px;line-height:1.6">
      Gracias por ser <strong>Ocēlōtl</strong>, el plan de referencia del pueblo. Entra a tu panel para ver el detalle y actualizar tus fotos, horarios y promociones.
    </p>
    <p style="margin:18px 0 0">
      <a href="${DASHBOARD_URL}" style="display:inline-block;background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;font-weight:700;font-size:15px;padding:12px 24px;border-radius:9999px;text-decoration:none">Ver mi panel</a>
    </p>
    <p style="margin:26px 0 0;color:#9A8E7C;font-size:12px;line-height:1.5">En Malinalco · El directorio del Pueblo Mágico<br/>Recibes este correo por tu plan Ocēlōtl.</p>
  </div>
  </body></html>`

  return { html, subject: `${nombre}, tus números de ${mesNombre} en En Malinalco 🐆` }
}

export async function enviarReporteMensual({ email, negocio, stats }) {
  if (!process.env.RESEND_API_KEY) throw new Error("Falta RESEND_API_KEY")
  if (!email) throw new Error("Falta el email del destinatario")

  const resend = new Resend(process.env.RESEND_API_KEY)
  const { html, subject } = renderReporteMensual({ negocio, stats })

  // Resend no lanza el error: lo devuelve. Sin esto, un rechazo contaba como enviado.
  const { data, error } = await resend.emails.send({
    from: FROM,
    to: email,
    subject,
    html,
  })
  if (error) throw new Error(`Resend: ${error.message || error.name}`)
  return data
}
