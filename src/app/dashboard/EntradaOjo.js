// Entrada al Ojo de Jaguar en el panel ("Mirada con placa", elegida por Schummi, 31-dic-2026):
// ojo y piel de jaguar sobre negro, y placa de oro con datos reales del negocio.
// `acciones` = cuántas acciones hay esta semana; `franja` = "Vie 18–21 h" o null si faltan visitas.

// Dibujo con azar fijo: siempre sale igual y se calcula una sola vez.
let semilla = 7
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647
const r1 = (n) => Math.round(n * 10) / 10

// Manchas de la piel, en dos grosores para que no se vean calcadas.
const PIEL = (() => {
  const trazos = { fino: '', grueso: '' }
  const paso = 46
  for (let f = 0; f < 7; f++) {
    for (let c = 0; c < 23; c++) {
      const x = c * paso + (f % 2 ? paso / 2 : 0) + azar() * 18 - 9
      const y = f * paso * 0.86 + azar() * 14 - 7
      const q = 12 + azar() * 6
      const n = azar() > 0.6 ? 5 : 4
      const giro = azar() * 6
      for (let i = 0; i < n; i++) {
        const a = giro + (i * 6.283) / n + azar() * 0.35
        const b = a + (6.283 / n) * (0.3 + azar() * 0.38)
        const m = (a + b) / 2
        const k = q * (0.95 + azar() * 0.12)
        trazos[azar() > 0.5 ? 'grueso' : 'fino'] +=
          `M${r1(x + q * Math.cos(a))} ${r1(y + q * 0.85 * Math.sin(a))}` +
          `Q${r1(x + k * 1.15 * Math.cos(m))} ${r1(y + k * Math.sin(m))} ${r1(x + q * Math.cos(b))} ${r1(y + q * 0.85 * Math.sin(b))}`
      }
      trazos.fino += `M${r1(x - 2)} ${r1(y)}l${r1(3 * azar())} 1`
    }
  }
  return trazos
})()

// Fibras del iris, oscuras y claras.
const IRIS = (() => {
  const t = { oscuras: '', claras: '' }
  for (let i = 0; i < 150; i++) {
    const a = (i / 150) * 6.283 + azar() * 0.03
    const d = 15 + azar() * 12
    const h = 50 + azar() * 12
    t[azar() > 0.45 ? 'oscuras' : 'claras'] +=
      `M${r1(200 + d * Math.cos(a))} ${r1(100 + d * Math.sin(a))}L${r1(200 + h * Math.cos(a + 0.05))} ${r1(100 + h * Math.sin(a + 0.05))}`
  }
  return t
})()

const PARPADO = 'M22 116C70 48 140 22 205 24C280 26 340 62 384 92C330 150 270 176 200 174C130 172 70 150 22 116Z'

const CSS = `
.eo {
  display: block; width: 100%; margin-top: 14px; padding: 3px; border: 0; border-radius: 18px; overflow: hidden;
  cursor: pointer; text-align: left; font-family: inherit; color: #21180A;
  background: linear-gradient(112deg, #B98A2B, #F1D887 22%, #D8AE4B 45%, #F7E6A8 63%, #C5952F 84%, #E6C56A);
  box-shadow: 0 16px 40px rgba(0,0,0,0.36); transition: transform .25s ease, box-shadow .25s ease;
}
.eo:hover { transform: translateY(-2px); box-shadow: 0 22px 50px rgba(0,0,0,0.44); }
.eo:focus-visible { outline: 3px solid #F6E6A6; outline-offset: 3px; }
.eo span, .eo strong { display: block; }
.eo-noche {
  position: relative; overflow: hidden; min-height: 176px; border-radius: 15px 15px 0 0; color: #F6F0E0;
  background: linear-gradient(100deg, #070B08, #0B120D 50%, #151006);
}
.eo .eo-noche { display: flex; align-items: center; }
.eo-piel { position: absolute; right: 0; top: -20px; width: 1000px; height: 300px; opacity: .2; }
.eo-velo { position: absolute; inset: 0; background: linear-gradient(90deg, #070B08 28%, rgba(7,11,8,.35) 70%, rgba(7,11,8,0)); }
.eo-ojo { position: absolute; right: 24px; top: 50%; width: 326px; transform: translateY(-50%); overflow: visible; }
.eo-halo { animation: eoHalo 4.5s ease-in-out infinite; }
.eo-pupila { transform-origin: 200px 100px; transition: transform .5s ease; }
.eo:hover .eo-pupila { transform: scaleX(.6); }
@keyframes eoHalo { 0%, 100% { opacity: .65 } 50% { opacity: 1 } }
.eo-texto { position: relative; padding: 22px 28px; }
.eo-sobre { margin-bottom: 6px; font-size: 11px; line-height: 1.3; font-weight: 700; letter-spacing: .13em; text-transform: uppercase; color: #E7C86A; }
.eo-nombre {
  padding-bottom: 3px; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 37px; line-height: 1.1; letter-spacing: -.015em;
  background: linear-gradient(95deg, #FFF6D6, #E7C86A 60%, #C9982F); -webkit-background-clip: text; background-clip: text; color: transparent;
}
.eo-lema { margin-top: 6px; font-size: 14.5px; line-height: 1.45; color: rgba(246,240,224,.8); }
.eo .eo-lema b { color: #F3DC8F; font-weight: 700; }
.eo .eo-placa { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 14px 12px 28px; box-shadow: inset 0 1px 0 rgba(255,255,255,.55); }
.eo .eo-datos { display: flex; align-items: center; gap: 22px; }
.eo .eo-dato { display: flex; align-items: center; gap: 10px; font-size: 13.5px; line-height: 1.25; font-weight: 500; color: #3A2A0C; }
.eo-dato + .eo-dato { padding-left: 22px; border-left: 1px solid rgba(60,38,5,.35); }
.eo-dato strong { font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 25px; line-height: 1.1; color: #21180A; white-space: nowrap; font-variant-numeric: lining-nums; }
.eo .eo-ver {
  flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 21px; border-radius: 99px;
  font-size: 14.5px; font-weight: 700; white-space: nowrap; background: #101C13; color: #F6E6A6; box-shadow: 0 4px 12px rgba(50,30,0,.35);
}
@media (max-width: 700px) {
  .eo .eo-noche { align-items: flex-end; min-height: 238px; }
  .eo-ojo { width: 232px; top: 8px; right: 50%; transform: translateX(50%); }
  .eo-velo { background: linear-gradient(0deg, #070B08 42%, rgba(7,11,8,.15)); }
  .eo-texto { padding: 0 18px 16px; }
  .eo-sobre { margin-bottom: 3px; }
  .eo-nombre { font-size: 32px; }
  .eo-lema { margin-top: 3px; font-size: clamp(10px, 3.25vw, 12.8px); }
  .eo .eo-placa { gap: 10px; padding: 11px 12px 11px 18px; }
  .eo .eo-datos { gap: 14px; }
  .eo .eo-dato { display: block; max-width: 150px; font-size: 11.5px; text-wrap: balance; }
  .eo-dato + .eo-dato { padding-left: 14px; }
  .eo-dato strong { margin-bottom: 2px; font-size: 21px; }
  .eo .eo-ver { width: 46px; height: 46px; padding: 0; }
  .eo .eo-ver span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
}
@media (prefers-reduced-motion: reduce) { .eo, .eo-halo, .eo-pupila { animation: none; transition: none; } }
`

// El ojo dibujado. También lo usa el medidor del reporte (InsightsDrawer); `id` evita gradientes repetidos.
export function OjoVivo({ id }) {
  return (
    <svg className="eo-ojo" viewBox="0 0 400 200" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-iris`} cx=".5" cy=".55" r=".55">
          <stop stopColor="#FFF6CC" /><stop offset=".4" stopColor="#F2CE5E" /><stop offset=".78" stopColor="#C08A22" /><stop offset="1" stopColor="#3E2606" />
        </radialGradient>
        <linearGradient id={`${id}-oro`}><stop stopColor="#8A6217" /><stop offset=".5" stopColor="#F8E7A8" /><stop offset="1" stopColor="#A87A1B" /></linearGradient>
        <radialGradient id={`${id}-luz`}><stop offset=".45" stopColor="#E7B93F" stopOpacity=".55" /><stop offset="1" stopColor="#E7B93F" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-sombra`} x2="0" y2="1"><stop stopColor="#040805" /><stop offset=".42" stopColor="#040805" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}-corte`}><path d={PARPADO} /></clipPath>
      </defs>
      <ellipse className="eo-halo" cx="203" cy="100" rx="235" ry="122" fill={`url(#${id}-luz)`} />
      <path d={PARPADO} fill="#060C08" />
      <g clipPath={`url(#${id}-corte)`}>
        <circle cx="200" cy="100" r="64" fill={`url(#${id}-iris)`} />
        <path d={IRIS.oscuras} stroke="#5A3808" strokeWidth="1.1" opacity=".5" />
        <path d={IRIS.claras} stroke="#FFF0B0" strokeWidth="1" opacity=".5" />
        <circle cx="200" cy="100" r="64" stroke="#2A1804" strokeWidth="5" />
        <path className="eo-pupila" d="M200 44C216 72 216 128 200 156C184 128 184 72 200 44Z" fill="#050805" />
        <path d={PARPADO} fill={`url(#${id}-sombra)`} />
        <ellipse cx="180" cy="74" rx="9" ry="6.5" fill="#FFFDF2" transform="rotate(-25 180 74)" />
        <circle cx="222" cy="128" r="3" fill="#FFFDF2" opacity=".6" />
      </g>
      <path d={PARPADO} stroke={`url(#${id}-oro)`} strokeWidth="4" strokeLinejoin="round" />
      <path d="M12 92C70 28 140 4 207 6C285 8 345 42 392 74" stroke={`url(#${id}-oro)`} strokeWidth="1.4" opacity=".55" strokeLinecap="round" />
    </svg>
  )
}

export default function EntradaOjo({ acciones = 0, franja = null, onClick }) {
  return (
    <>
      <style>{CSS}</style>
      <button type="button" className="eo" onClick={onClick}>
        <span className="eo-noche">
          <svg className="eo-piel" viewBox="0 0 1000 300" fill="none" stroke="#DCB24A" strokeLinecap="round" aria-hidden="true">
            <path d={PIEL.fino} strokeWidth="5.5" />
            <path d={PIEL.grueso} strokeWidth="8.5" />
          </svg>
          <span className="eo-velo" />
          <OjoVivo id="eo" />
          <span className="eo-texto">
            <span className="eo-sobre">IA y datos de tu negocio</span>
            <span className="eo-nombre">Ojo de Jaguar</span>
            <span className="eo-lema">Google cuenta. Nosotros entendemos. <b>Tú vendes.</b></span>
          </span>
        </span>
        <span className="eo-placa">
          <span className="eo-datos">
            {acciones > 0
              ? <span className="eo-dato"><strong>{acciones}</strong><span>{acciones === 1 ? 'acción' : 'acciones'} para esta semana</span></span>
              : <span className="eo-dato"><span>Tu negocio, leído por el Jaguar</span></span>}
            {franja && <span className="eo-dato"><strong>{franja}</strong><span>cuando más te buscan</span></span>}
          </span>
          <span className="eo-ver">
            <span>Ver qué hacer</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </span>
      </button>
    </>
  )
}
