// Chequeo DIARIO del flujo de pagos (ver src/lib/paymentsHealth.js).
// Lo dispara Vercel Cron (vercel.json). Si algo falla, manda correo de alerta
// al dueño (NOTIFY_TO, por defecto soporte@enmalinalco.com) vía Resend.
//
// Seguridad: igual que el reporte mensual, exige Authorization: Bearer ${CRON_SECRET}.
// Para correrlo a mano:
//   curl -H "Authorization: Bearer $CRON_SECRET" https://enmalinalco.com/api/cron/payments-health
import { runPaymentsHealth, alertaPagosEmail } from '@/lib/paymentsHealth'
import { sendOwnerEmail } from '@/lib/notify'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request) {
  const auth = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  const result = await runPaymentsHealth({ deep: true })

  if (!result.ok) {
    console.error('[payments-health] FALLAS:', JSON.stringify(result.fallas))
    const { subject, html } = alertaPagosEmail(result)
    await sendOwnerEmail(subject, html)
  } else {
    console.log('[payments-health] todo en orden')
  }

  // 200 aunque falle: el aviso ya salió por correo y así Vercel no reintenta
  // en bucle. El detalle queda en el JSON y en los logs.
  return Response.json(result)
}
