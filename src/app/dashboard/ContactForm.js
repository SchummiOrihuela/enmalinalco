'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabaseBrowser'
import { BrandTile } from '@/app/components/BrandIcon'
import { coordsFromText, enZonaMalinalco } from '@/lib/geo'
import { Placa } from './Vitrina'

const FIELDS = [
  { key: 'whatsapp', brand: 'whatsapp', label: 'WhatsApp', placeholder: '55 1234 5678', hint: 'Solo el número, con lada' },
  { key: 'instagram', brand: 'instagram', label: 'Instagram', placeholder: '@tunegocio o el enlace de tu perfil' },
  { key: 'facebook', brand: 'facebook', label: 'Facebook', placeholder: 'Enlace de tu página de Facebook' },
  { key: 'maps_url', brand: 'maps', label: 'Google Maps', placeholder: 'Pega el enlace de tu ubicación en Maps', hint: 'En Google Maps → Compartir → Copiar enlace' },
]

const AYUDA_MAPS = 'Abre tu negocio en Google Maps, toca Compartir → Copiar enlace y pégalo de nuevo.'

export default function ContactForm({ business }) {
  const [form, setForm] = useState({
    address: business?.address || '',
    whatsapp: business?.whatsapp || '',
    instagram: business?.instagram || '',
    facebook: business?.facebook || '',
    maps_url: business?.maps_url || '',
    lat: business?.lat ?? '',
    lng: business?.lng ?? '',
  })
  const [msg, setMsg] = useState(null)
  const [geoMsg, setGeoMsg] = useState(null)
  const [geoBusy, setGeoBusy] = useState(false)
  const supabase = createClient()

  function set(key, val) {
    setForm((f) => ({ ...f, [key]: val }))
  }

  // Saca lat/lng del enlace de Google Maps para evitar que el dueño
  // tenga que copiarlas a mano. Primero intenta en el navegador (enlaces
  // completos); si no, pide al servidor que resuelva el enlace corto.
  async function autolocalizar() {
    const url = (form.maps_url || '').trim()
    if (!url) {
      setGeoMsg('Primero pega tu enlace de Google Maps en el campo de arriba.')
      return
    }
    setGeoBusy(true)
    setGeoMsg('Buscando tu ubicación…')
    let coords = coordsFromText(url)
    if (coords && !enZonaMalinalco(coords.lat, coords.lng)) {
      setGeoMsg(`Ese enlace marca un punto fuera de Malinalco. ${AYUDA_MAPS}`)
      setGeoBusy(false)
      return
    }
    if (!coords) {
      try {
        const r = await fetch('/api/geo/from-maps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        })
        const data = await r.json()
        if (r.ok && data.lat != null && data.lng != null) coords = data
        else setGeoMsg(data.error || `No pudimos leer ese enlace. ${AYUDA_MAPS}`)
      } catch {
        setGeoMsg(`No pudimos leer ese enlace. ${AYUDA_MAPS}`)
      }
    }
    if (coords) {
      setForm((f) => ({ ...f, lat: coords.lat, lng: coords.lng }))
      setGeoMsg('¡Listo! Encontramos tu ubicación. Revísala y guarda.')
    }
    setGeoBusy(false)
  }

  async function handleSave() {
    // Coordenadas: texto vacío -> null; de lo contrario número válido.
    const toCoord = (v) => {
      if (v === '' || v == null) return null
      const n = Number(String(v).trim())
      return isFinite(n) ? n : null
    }
    if ((form.lat !== '' && toCoord(form.lat) === null) ||
        (form.lng !== '' && toCoord(form.lng) === null)) {
      setMsg('Error: latitud y longitud deben ser números (ej. 18.9487 y -99.4939).')
      return
    }
    setMsg('Guardando...')
    const payload = { ...form, lat: toCoord(form.lat), lng: toCoord(form.lng) }
    const { error } = await supabase
      .from('businesses')
      .update(payload)
      .eq('id', business.id)
    if (error) setMsg('Error: ' + error.message)
    else setMsg('Datos guardados.')
  }

  return (
    <>
    <div className="vt-cu">

      {/* Dirección (ancho completo) */}
      <div className="vt-f" style={{ marginBottom: '18px' }}>
      <label htmlFor="ct-address">Dirección</label>
      <div style={{ display: 'flex', gap: '11px', alignItems: 'center' }}>
        <BrandTile brand="address" />
        <input
          id="ct-address"
          className="vt-in"
          value={form.address}
          onChange={(e) => set('address', e.target.value)}
          placeholder="Calle, número, colonia, Malinalco"
        />
      </div>
      </div>

      {/* Redes y Maps */}
      {FIELDS.map((f) => (
        <div key={f.key} className="vt-f" style={{ marginBottom: '18px' }}>
          <label htmlFor={`ct-${f.key}`}>{f.label}</label>
          <div style={{ display: 'flex', gap: '11px', alignItems: 'center' }}>
            <BrandTile brand={f.brand} />
            <input
              id={`ct-${f.key}`}
              className="vt-in"
              value={form[f.key]}
              onChange={(e) => set(f.key, e.target.value)}
              placeholder={f.placeholder}
            />
          </div>
          {f.hint && (
            <p className="vt-ayuda" style={{ marginLeft: '51px' }}>
              {f.hint}
            </p>
          )}
        </div>
      ))}

      {/* Ubicación en el mapa (coordenadas) */}
      <div style={{
        marginTop: '6px',
        padding: '16px 18px',
        background: 'rgba(220,178,74,0.07)',
        border: '1px solid rgba(220,178,74,0.42)',
        borderRadius: '12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '8px' }}>
          <BrandTile brand="maps" />
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink)' }}>Tu punto en el Mapa de Malinalco</span>
        </div>
        <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--ink)', opacity: 0.75, margin: '0 0 12px' }}>
          Te sugerimos agregar tu ubicación para que tu negocio aparezca como un pin en el
          <strong> mapa dinámico de Malinalco</strong>, donde los visitantes te encuentran sin salir
          del Directorio.
          <br />
          <span style={{ opacity: 0.85 }}>
            Es muy fácil: pega tu enlace de Google Maps en el campo de arriba y toca
            <strong> «Sacar del enlace de Maps»</strong>. Nosotros ponemos la latitud y longitud por ti.
          </span>
        </p>

        <button
          type="button"
          onClick={autolocalizar}
          disabled={geoBusy}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            padding: '10px 18px', fontSize: '14px', fontWeight: 700, fontFamily: 'inherit',
            color: '#21180A', background: 'linear-gradient(100deg, #D2A33C, #F7E6A8 60%, #DDB453)',
            border: 'none', borderRadius: '9999px',
            cursor: geoBusy ? 'wait' : 'pointer', opacity: geoBusy ? 0.7 : 1,
            marginBottom: '12px',
          }}
        >
          📍 {geoBusy ? 'Buscando…' : 'Sacar del enlace de Maps'}
        </button>
        {geoMsg && (
          <p style={{
            fontSize: '12.5px', margin: '0 0 12px', lineHeight: 1.5,
            color: geoMsg.startsWith('¡Listo') ? 'var(--verde)' : 'var(--terra)',
          }}>
            {geoMsg}
          </p>
        )}

        <div style={{ display: 'flex', gap: '11px', flexWrap: 'wrap' }}>
          <div className="vt-f" style={{ flex: '1 1 140px' }}>
            <label htmlFor="ct-lat">Latitud</label>
            <input
              id="ct-lat"
              className="vt-in"
              value={form.lat}
              readOnly
              tabIndex={-1}
              placeholder="Se llena solo"
              style={{ background: 'transparent', borderStyle: 'dashed', cursor: 'not-allowed' }}
            />
          </div>
          <div className="vt-f" style={{ flex: '1 1 140px' }}>
            <label htmlFor="ct-lng">Longitud</label>
            <input
              id="ct-lng"
              className="vt-in"
              value={form.lng}
              readOnly
              tabIndex={-1}
              placeholder="Se llena solo"
              style={{ background: 'transparent', borderStyle: 'dashed', cursor: 'not-allowed' }}
            />
          </div>
        </div>
        <p className="vt-ayuda">
          Estos campos se llenan automáticamente con el botón de arriba.
        </p>
      </div>

    </div>

    <Placa msg={msg} texto="Que te encuentren y te escriban con un solo toque.">
      <button type="button" onClick={handleSave} className="vt-btn">Guardar datos</button>
    </Placa>
    </>
  )
}
