// Acceso al panel: piezas compartidas por la portada y /login.

// Correo que pidió su acceso: la portada se lo pasa a /login por aquí para que
// solo falte escribir el código (nunca por la URL: es un dato personal).
export const K_CORREO = 'em_correo_acceso'

// Errores de Supabase Auth en palabras del cliente.
export function mensajeAcceso(error) {
  const code = error?.code || ''
  const msg = error?.message || ''
  if (code === 'over_email_send_rate_limit' || /only request this after|rate limit/i.test(msg)) {
    return 'Acabamos de enviarte un correo. Espera un minuto antes de pedir otro.'
  }
  if (code === 'otp_expired' || /expired|invalid.*(token|otp)|token.*invalid/i.test(msg)) {
    return 'Ese código no es correcto o ya venció. Revisa que sea el del correo más reciente.'
  }
  if (code === 'validation_failed' || code === 'email_address_invalid' || /email/i.test(msg)) {
    return 'Revisa que tu correo esté bien escrito.'
  }
  return 'Algo falló de nuestro lado. Inténtalo de nuevo en un momento.'
}
