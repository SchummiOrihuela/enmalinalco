// Eventos del landing con fecha de salida: al pasar su último día, la tarjeta del evento
// se cambia sola por la tarjeta fija de ese espacio. Las fechas van en hora de México.

// Fecha de hoy en Malinalco, "AAAA-MM-DD" (comparable como texto).
export function hoyEnMalinalco(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

// El evento se ve durante todo su último día; vence al siguiente.
export function eventoVencido(hasta, hoy = hoyEnMalinalco()) {
  return hoy > hasta;
}

// HTML de un espacio con evento temporal y tarjeta fija de respaldo.
export function espacioEvento({ hasta, evento, fijo }) {
  return `<div class="ev-slot" data-ev-hasta="${hasta}"><div data-ev="evento">${evento}</div><div data-ev="fijo" hidden>${fijo}</div></div>`;
}

// La portada es estática: el cambio se hace al abrirla en el navegador, sin volver a publicar.
export function aplicarEventos(raiz, hoy = hoyEnMalinalco()) {
  raiz.querySelectorAll('[data-ev-hasta]').forEach((el) => {
    const vencido = eventoVencido(el.dataset.evHasta, hoy);
    el.querySelector('[data-ev="evento"]').hidden = vencido;
    el.querySelector('[data-ev="fijo"]').hidden = !vencido;
  });
}
