import { BrandTile } from '@/app/components/BrandIcon'

// Tarjetas de números del panel. Cada dato tiene su propio renglón (nombre, total, lo del mes)
// para que nada se encime aunque el total llegue a miles.
// `last` es el total guardado en el corte del día 1: total − last = lo sumado este mes.

const num = (n) => Number(n).toLocaleString('es-MX')

const TONO = {
  views: '#DCB24A',
  whatsapp: '#25D366',
  phone: '#7CB689',
  maps: '#EA4335',
  instagram: '#E1306C',
  facebook: '#1877F2',
}

const CSS = `
.sc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
@media (min-width: 700px) {
  .sc-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  .sc-grid.de-seis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
.sc {
  position: relative; overflow: hidden; min-width: 0;
  display: flex; flex-direction: column;
  padding: 16px 16px 13px; border-radius: 18px;
  background:
    radial-gradient(130px 110px at 100% 0%, color-mix(in srgb, var(--tono) 20%, transparent), transparent),
    linear-gradient(160deg, rgba(246,240,224,0.075), rgba(246,240,224,0.02));
  border: 1px solid rgba(220,178,74,0.22);
  box-shadow: 0 6px 18px rgba(0,0,0,0.16);
  transition: transform .22s cubic-bezier(.2,.7,.3,1), border-color .22s;
}
.sc.principal { border-color: rgba(220,178,74,0.6); }
.sc:hover { transform: translateY(-3px); border-color: rgba(220,178,74,0.6); }
.sc-top { display: flex; align-items: center; gap: 10px; min-height: 36px; }
.sc-label { min-width: 0; font-size: 13px; line-height: 1.25; font-weight: 500; color: rgba(246,240,224,0.82); }
.sc-total {
  margin: 14px 0 13px; line-height: 1; color: #F6F0E0;
  font-family: 'Fraunces', Georgia, serif; font-weight: 600;
  font-size: clamp(32px, 9vw, 40px); letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums lining-nums;
}
.sc-mes {
  margin-top: auto; padding-top: 10px; border-top: 1px solid rgba(246,240,224,0.1);
  display: flex; align-items: center; gap: 6px;
  font-size: 12.5px; line-height: 1.2; color: rgba(246,240,224,0.62);
  font-variant-numeric: tabular-nums lining-nums;
}
.sc-mes.sube { color: rgba(246,240,224,0.82); }
.sc-mes b { color: #7FD894; font-weight: 700; font-size: 13.5px; }
.sc-mes svg { flex-shrink: 0; color: #7FD894; }
@media (max-width: 370px) {
  .sc { padding: 14px 13px 12px; }
  .sc-top { flex-direction: column; align-items: flex-start; }
  .sc-total { font-size: 28px; }
}
@media (prefers-reduced-motion: reduce) {
  .sc { transition: none; }
  .sc:hover { transform: none; }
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
          return (
            <div key={s.brand} className={s.brand === 'views' ? 'sc principal' : 'sc'} style={{ '--tono': TONO[s.brand] }}>
              <div className="sc-top">
                <BrandTile brand={s.brand} size={36} />
                <span className="sc-label">{s.label}</span>
              </div>
              <div className="sc-total">{num(total)}</div>
              {mes > 0 ? (
                <div className="sc-mes sube">
                  <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1 L9.4 8.6 L0.6 8.6 Z" fill="currentColor" /></svg>
                  <span><b>{num(mes)}</b> este mes</span>
                </div>
              ) : (
                <div className="sc-mes">{hayCorte ? 'Sin nuevos este mes' : 'Total acumulado'}</div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
