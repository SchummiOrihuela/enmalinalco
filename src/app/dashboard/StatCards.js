// Tarjetas de números del panel ("Noche y oro", elegida por Schummi, 31-dic-2026):
// las vistas en placa de oro y los contactos en negro, a juego con la entrada al Ojo de Jaguar.
// `last` es el total guardado en el corte del día 1: total − last = lo sumado este mes.

const num = (n) => Number(n).toLocaleString('es-MX')

const MARCA = {
  views: {
    tono: '#21180A',
    icono: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></>,
  },
  whatsapp: {
    tono: '#3FE07F',
    icono: <><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z" /><path d="M9 8.6c-.3 3.2 3.2 6.5 6.3 6.3l.9-1.7-2.2-1.2-1 .9a5 5 0 0 1-1.9-1.9l.9-1-1.2-2.2z" fill="currentColor" stroke="none" /></>,
  },
  phone: {
    tono: '#9AD3A8',
    icono: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.94.36 1.86.7 2.73a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.87.34 1.79.57 2.73.7A2 2 0 0 1 22 16.92z" />,
  },
  maps: {
    tono: '#FF7A6B',
    icono: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>,
  },
  instagram: {
    tono: '#FF7DB0',
    icono: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" /></>,
  },
  facebook: {
    tono: '#6FB1FF',
    icono: <path fill="currentColor" stroke="none" d="M15 3h-3a4 4 0 0 0-4 4v3H5v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
  },
}

const CSS = `
.sc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.sc-grid.de-seis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sc {
  min-width: 0; display: flex; flex-direction: column; padding: 12px 10px 11px; border-radius: 14px;
  background: linear-gradient(165deg, #0F1812, #070B08);
  border: 1px solid rgba(220,178,74,0.36);
  box-shadow: 0 10px 24px rgba(0,0,0,0.28);
}
.sc-top { display: flex; align-items: center; gap: 5px; color: var(--tono); }
.sc-top svg { flex: none; }
.sc-label { font-size: 12px; line-height: 1.3; font-weight: 600; color: rgba(246,240,224,0.88); }
.sc-total {
  margin: 13px 0 9px; line-height: 1; color: #F3E3AE;
  font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 33px; letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums lining-nums;
}
/* De mil en adelante el número baja un poco para caber en los cuadros angostos. */
.sc-total.largo { font-size: 25px; line-height: 33px; }
.sc-mes { margin-top: auto; font-size: 11.5px; line-height: 1.25; color: rgba(246,240,224,0.66); font-variant-numeric: tabular-nums lining-nums; }
.sc-mes.sube { color: rgba(246,240,224,0.85); }
.sc-mes b { color: #7FD894; font-weight: 700; white-space: nowrap; }
.sc.principal {
  background: linear-gradient(112deg, #C5952F, #F1D887 30%, #D8AE4B 58%, #F7E6A8 80%, #C5952F);
  border-color: #F1D887; box-shadow: 0 10px 26px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.6);
}
.principal .sc-label, .principal .sc-total, .principal .sc-mes, .principal .sc-mes b { color: #21180A; }
@media (min-width: 701px) {
  .sc-grid { grid-template-columns: 1.45fr repeat(3, minmax(0, 1fr)); }
  .sc-grid.de-seis { grid-template-columns: 1.45fr repeat(5, minmax(0, 1fr)); }
  .sc { padding: 13px 12px 12px; }
  .sc-top { gap: 7px; }
  .sc-label { font-size: 12.5px; }
  .principal .sc-total { margin: 7px 0 6px; font-size: 44px; line-height: 1; }
  .principal .sc-total.largo { font-size: 38px; line-height: 44px; }
}
@media (max-width: 370px) {
  .sc { padding-inline: 8px; }
  .sc-label { font-size: 11px; letter-spacing: -0.01em; }
}
`

export default function StatCards({ stats }) {
  return (
    <>
      <style>{CSS}</style>
      <div className={stats.length === 6 ? 'sc-grid de-seis' : 'sc-grid'}>
        {stats.map((s) => {
          const total = s.total || 0
          const hayCorte = s.last !== null && s.last !== undefined
          const mes = hayCorte ? total - s.last : 0
          const { tono, icono } = MARCA[s.brand]
          return (
            <div key={s.brand} className={s.brand === 'views' ? 'sc principal' : 'sc'} style={{ '--tono': tono }}>
              <div className="sc-top">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icono}</svg>
                <span className="sc-label">{s.label}</span>
              </div>
              <div className={total >= 1000 ? 'sc-total largo' : 'sc-total'}>{num(total)}</div>
              {mes > 0
                ? <div className="sc-mes sube"><b>▲ {num(mes)}</b> este mes</div>
                : <div className="sc-mes">{hayCorte ? 'Sin nuevos' : 'En total'}</div>}
            </div>
          )
        })}
      </div>
    </>
  )
}
