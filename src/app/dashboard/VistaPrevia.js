import { slugDeCategoria } from '@/lib/categorias'
import { precioFicha } from '@/lib/texto'

// Tarjeta que resume la ficha y cambia mientras el dueño escribe. Lo que falta se ve en gris.
// Precio, giro y texto del botón siguen las mismas reglas que /negocio/[slug].
export default function VistaPrevia({ name, description, category, giro, precio, foto, horario }) {
  const esHospedaje = category && slugDeCategoria(category) === 'hospedaje'
  const monto = precioFicha(precio, description)
  const etiqueta = [giro.trim(), category].filter(Boolean).join(' · ')
  return (
    <div className="vt-previa">
      <p className="vt-ceja">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>
        Así te ve el turista
      </p>
      <div className="vp">
        <div className="vp-foto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {foto ? <img src={foto} alt="" /> : <a href="#sec-fotos">Aquí va tu foto principal</a>}
          {etiqueta && <span className="vp-giro">{etiqueta}</span>}
        </div>
        <div className="vp-tx">
          <strong className={name.trim() ? undefined : 'falta'}>{name.trim() || 'El nombre de tu negocio'}</strong>
          <p className={description.trim() ? 'vp-desc' : 'vp-desc falta'}>{description.trim() || 'Aquí se lee qué te hace especial.'}</p>
          {monto && <p className="vp-precio">{esHospedaje ? 'Noche desde' : 'Desde'}<b>{monto}</b></p>}
          <p className="vp-wa" aria-hidden="true">{esHospedaje ? 'Reservar por WhatsApp' : 'Escribir por WhatsApp'}</p>
          <p className={horario ? 'vp-hora' : 'vp-hora falta'}>{horario || 'Tu horario, cuando lo guardes'}</p>
        </div>
      </div>
      <p className="vt-nota">Cambia mientras escribes</p>
    </div>
  )
}
