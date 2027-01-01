import './vitrina.css'

const ICONOS = {
  negocio: <><path d="M3 11l9-8 9 8" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>,
  contacto: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>,
  horario: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  fotos: <><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="8.5" cy="10" r="1.6" /><path d="M4 17l5-4 3.5 2.5L16 12l4.5 4" /></>,
  preguntas: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8.5 9.5h7M8.5 12.5h4" /></>,
  resenas: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.200 9.500l6.100-.9z" />,
  planes: <><path d="M4 8l4 4 4-7 4 7 4-4-1.500 10h-13z" /></>,
}

// Tarjeta negro y oro de cada sección del panel. Los formularios de adentro ponen su
// contenido en `.vt-cu` y cierran con <Placa>.
export default function Vitrina({ id, icono, ceja, titulo, children }) {
  return (
    <section id={id} className="vt">
      <div className="vt-cab">
        <span className="vt-med" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONOS[icono]}</svg>
        </span>
        <div>
          <p className="vt-ceja">{ceja}</p>
          <h2>{titulo}</h2>
        </div>
      </div>
      {children}
    </section>
  )
}

// Placa de oro al pie: el aviso (`msg`) toma el lugar del texto mientras exista.
export function Placa({ msg, texto, children }) {
  return (
    <div className="vt-placa">
      <div role="status">
        {msg ? <p className={msg.startsWith('Error') ? 'vt-msg mal' : 'vt-msg'}>{msg}</p> : <p>{texto}</p>}
      </div>
      {children}
    </div>
  )
}
