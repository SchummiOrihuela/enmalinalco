// Cómo va la ficha frente al promedio de su categoría (Cuāuhtli en adelante).
// `vistas` y `promedio` son totales; `n` = negocios visibles de la categoría.

const num = (v) => Math.round(v).toLocaleString('es-MX')

const TRAZO = {
  up: 'M12 32 L20 24.5 L25.5 28.5 L36 16.5 M28.5 16 H36.5 V24',
  down: 'M12 17 L20 24.5 L25.5 20.5 L36 32 M28.5 32.5 H36.5 V24.5',
  even: 'M12 20.5 H36 M12 28 H36',
}

const CSS = `
.cc {
  --acento: #7FD894;
  margin-top: 16px; padding: 16px 20px; border-radius: 16px; color: #F6F0E0;
  display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(180px, 230px);
  align-items: center; gap: 12px 18px;
  background:
    radial-gradient(260px 150px at 0% 0%, rgba(220,178,74,0.17), transparent 72%),
    linear-gradient(160deg, #1F3A27 0%, #122017 100%);
  border: 1px solid rgba(220,178,74,0.45);
  box-shadow: 0 10px 30px rgba(0,0,0,0.22);
}
.cc.down { --acento: #F0A37E; }
.cc.even { --acento: #E7C86A; }
.cc-sello { display: block; width: 54px; height: 54px; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.35)); }
.cc-giro { margin: 0 0 5px; font-size: 11px; line-height: 1.3; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 800; color: #E7C86A; }
.cc-frase { margin: 0; font-size: 14px; line-height: 1.45; color: rgba(246,240,224,0.88); }
.cc-frase b {
  margin-right: 7px; color: var(--acento); white-space: nowrap;
  font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 27px; line-height: 1;
  letter-spacing: -0.02em; font-variant-numeric: tabular-nums lining-nums;
}
.cc-barras { display: grid; gap: 9px; font-size: 12px; line-height: 1.2; color: rgba(246,240,224,0.74); }
.cc-fila { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 5px; font-variant-numeric: tabular-nums lining-nums; }
.cc-fila strong { color: #F6F0E0; }
.cc-riel { height: 5px; border-radius: 9px; background: rgba(246,240,224,0.1); overflow: hidden; }
.cc-riel i { display: block; height: 100%; min-width: 5px; border-radius: 9px; background: rgba(246,240,224,0.45); }
.cc-riel.tuya i { background: linear-gradient(90deg, #B98A22, #F3DC8F); }
@media (max-width: 700px) {
  .cc { grid-template-columns: auto minmax(0, 1fr); padding: 16px; gap: 14px; }
  .cc-barras { grid-column: 1 / -1; padding-top: 13px; border-top: 1px solid rgba(220,178,74,0.18); }
}
`

export default function ComparaCategoria({ vistas = 0, promedio, n, categoria }) {
  if (!(promedio > 0)) return null
  const pct = Math.round(((vistas - promedio) / promedio) * 100)
  const tono = pct >= 5 ? 'up' : pct <= -5 ? 'down' : 'even'
  const tope = Math.max(vistas, promedio)

  return (
    <>
      <style>{CSS}</style>
      <div className={`cc ${tono}`}>
        <svg className="cc-sello" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cc-oro" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FBEBB0" />
              <stop offset="0.5" stopColor="#DCB24A" />
              <stop offset="1" stopColor="#A87A1B" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22.5" fill="#14261A" stroke="url(#cc-oro)" strokeWidth="2" />
          <circle cx="24" cy="24" r="18.8" stroke="url(#cc-oro)" strokeWidth="0.7" opacity="0.55" />
          <path d={TRAZO[tono]} stroke="url(#cc-oro)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <div>
          <p className="cc-giro">Tu ficha en {categoria}</p>
          <p className="cc-frase">
            {tono === 'up' && <><b>+{num(pct)}%</b>más vistas que el promedio de tu categoría en el pueblo.</>}
            {tono === 'down' && <><b>{num(-pct)}%</b>por debajo del promedio. Sumar fotos o una mención suele ayudar.</>}
            {tono === 'even' && <>Vas en línea con el promedio de tu categoría en el pueblo.</>}
          </p>
        </div>

        <div className="cc-barras">
          <div>
            <div className="cc-fila"><span>Tu ficha</span><strong>{num(vistas)} vistas</strong></div>
            <div className="cc-riel tuya"><i style={{ width: `${(vistas / tope) * 100}%` }} /></div>
          </div>
          <div>
            <div className="cc-fila"><span>Promedio de {n} negocios</span><strong>{num(promedio)}</strong></div>
            <div className="cc-riel"><i style={{ width: `${(promedio / tope) * 100}%` }} /></div>
          </div>
        </div>
      </div>
    </>
  )
}
