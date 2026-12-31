// Latido de la ficha: monitor negro con trazo de oro y placa que explica los números de arriba.
// Es un adorno (el trazo no representa datos).

const LATIDO = 'q7 -9 14 0h9l5 6 8 -34 9 44 6 -16h9q9 -13 19 0'
const TRAZO = `M-10 34${[0, 1, 2, 3, 4].map((i) => `H${i * 170 + 62}${LATIDO}`).join('')}H900`

const CSS = `
.lf {
  margin-top: 14px; padding: 3px; border-radius: 18px; overflow: hidden; color: #33240A;
  background: linear-gradient(112deg, #B98A2B, #F1D887 22%, #D8AE4B 45%, #F7E6A8 63%, #C5952F 84%, #E6C56A);
  box-shadow: 0 14px 34px rgba(0,0,0,0.32);
}
.lf-monitor {
  padding: 8px 0; border-radius: 15px 15px 0 0;
  background:
    repeating-linear-gradient(90deg, rgba(220,178,74,0.07) 0 1px, transparent 1px 24px),
    repeating-linear-gradient(0deg, rgba(220,178,74,0.07) 0 1px, transparent 1px 20px),
    linear-gradient(100deg, #070B08, #0B120D 50%, #151006);
}
.lf-monitor svg { display: block; width: 100%; height: 64px; }
.lf-monitor path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.lf-base { stroke: rgba(220,178,74,0.3); stroke-width: 1.5; }
.lf-luz { stroke: #F3DC8F; stroke-width: 2.4; stroke-dasharray: 22 78; filter: drop-shadow(0 0 5px rgba(231,185,63,0.9)); animation: lfLuz 4.5s linear infinite; }
.lf-punta { stroke: #FFFBEA; stroke-width: 3.4; stroke-dasharray: 4 96; animation: lfPunta 4.5s linear infinite; }
@keyframes lfLuz { from { stroke-dashoffset: 122 } to { stroke-dashoffset: 22 } }
@keyframes lfPunta { from { stroke-dashoffset: 104 } to { stroke-dashoffset: 4 } }
.lf-placa { display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: 10px 22px; font-size: 13.5px; line-height: 1.4; }
.lf-placa p { margin: 0; }
.lf-placa b { color: #21180A; }
.lf-placa .lf-clave { font-size: 12px; white-space: nowrap; }
@media (max-width: 700px) {
  .lf-placa { flex-direction: column; align-items: flex-start; gap: 3px; padding: 10px 16px 12px; }
  .lf-placa .lf-clave { white-space: normal; }
}
@media (prefers-reduced-motion: reduce) {
  .lf-luz { animation: none; stroke-dasharray: none; }
  .lf-punta { display: none; }
}
`

export default function LatidoFicha() {
  return (
    <>
      <style>{CSS}</style>
      <div className="lf">
        <div className="lf-monitor">
          <svg viewBox="0 -6 720 68" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path className="lf-base" d={TRAZO} />
            <path className="lf-luz" d={TRAZO} pathLength="100" />
            <path className="lf-punta" d={TRAZO} pathLength="100" />
          </svg>
        </div>
        <div className="lf-placa">
          <p><b>Tu ficha está latiendo.</b> Gente que te descubre y te contacta.</p>
          <p className="lf-clave">Número grande: tu total. <b>▲</b> lo que sumaste este mes.</p>
        </div>
      </div>
    </>
  )
}
