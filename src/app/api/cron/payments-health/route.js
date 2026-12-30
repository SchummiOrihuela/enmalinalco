// REVISIÓN DIARIA de la web y los pagos (la ruta conserva su nombre original).
//   - src/lib/webHealth.js: páginas, fichas, WhatsApp, ingreso y base de datos.
//   - src/lib/paymentsHealth.js: Stripe de punta a punta.
// Lo dispara Vercel Cron (vercel.json). Solo si algo falla manda UN correo
// al dueño (NOTIFY_TO, por defecto soporte@enmalinalco.com) vía Resend.
//
// Seguridad: igual que el reporte mensual, exige Authorization: Bearer ${CRON_SECRET}.
// Para correrlo a mano:
//   curl -H "Authorization: Bearer $CRON_SECRET" https://enmalinalco.com/api/cron/payments-health
import { runPaymentsHealth } from '@/lib/paymentsHealth'
import { runWebHealth } from '@/lib/webHealth'
import { sendOwnerEmail, alertaRevisionEmail } from '@/lib/notify'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 120

export async function GET(request) {
  const auth = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  const [pagos, web] = await Promise.all([runPaymentsHealth({ deep: true }), runWebHealth()])
  const ok = pagos.ok && web.ok

  if (!ok) {
    console.error('[revision-diaria] FALLAS:', JSON.stringify([...web.fallas, ...pagos.fallas]))
    const { subject, html } = alertaRevisionEmail({ web, pagos })
    await sendOwnerEmail(subject, html)
  } else {
    console.log(`[revision-diaria] todo en orden (${web.checks.length + pagos.checks.length} revisiones)`)
  }

  // 200 aunque falle: el aviso ya salió por correo y así Vercel no reintenta
  // en bucle. El detalle queda en el JSON y en los logs.
  return Response.json({ ok, web, pagos })
}
