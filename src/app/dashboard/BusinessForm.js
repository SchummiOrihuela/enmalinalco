'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabaseBrowser'
import { CATEGORIAS } from '@/lib/categorias'
import { nombreBonito, textoBonito } from '@/lib/texto'
import { registrarPaso } from '@/lib/embudo'

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: 600,
  color: 'var(--ink)',
  opacity: 0.7,
  marginBottom: '6px',
}

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  fontSize: '15px',
  fontFamily: 'inherit',
  color: 'var(--ink)',
  background: 'var(--parch)',
  border: '1.5px solid rgba(128,128,128,0.25)',
  borderRadius: '10px',
  outline: 'none',
  marginBottom: '6px',
}

const helpStyle = {
  fontSize: '12.5px',
  lineHeight: 1.5,
  color: 'var(--ink)',
  opacity: 0.55,
  margin: '0 0 18px',
}

const btnStyle = {
  padding: '12px 28px',
  fontSize: '15px',
  fontWeight: 600,
  fontFamily: 'inherit',
  color: 'var(--parch)',
  background: 'var(--ink)',
  border: 'none',
  borderRadius: '9999px',
  cursor: 'pointer',
}

// Normaliza a slug amable: minúsculas, sin acentos, guiones.
function toSlug(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Ícono de categoría: el mismo SVG de línea del landing, sobre su color.
function CatIcon({ cat, size = 28 }) {
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: size,
      height: size,
      borderRadius: '8px',
      flexShrink: 0,
      background: cat.color,
      color: '#EFE7D0',
    }}>
      <svg
        viewBox="0 0 24 24"
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: cat.svg }}
      />
    </span>
  )
}

// Selector de categoría a medida (con íconos SVG, no emojis).
function CategorySelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const selected = CATEGORIAS.find((c) => c.nombre === value) || null

  useEffect(() => {
    function onDoc(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative', marginBottom: '18px' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          ...inputStyle,
          marginBottom: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        {selected
          ? <><CatIcon cat={selected} /><span style={{ fontWeight: 500 }}>{selected.nombre}</span></>
          : <span style={{ opacity: 0.5 }}>Selecciona una categoría…</span>}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--oro)"
          strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
          style={{ marginLeft: 'auto', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s ease' }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0,
          right: 0,
          zIndex: 20,
          maxHeight: '288px',
          overflowY: 'auto',
          background: 'var(--surf)',
          border: '1px solid rgba(128,128,128,0.2)',
          borderRadius: '12px',
          boxShadow: '0 12px 32px rgba(0,0,0,0.22)',
          padding: '6px',
        }}>
          {CATEGORIAS.map((c) => {
            const active = c.nombre === value
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => { onChange(c.nombre); setOpen(false) }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '11px',
                  padding: '9px 10px',
                  fontSize: '14px',
                  fontWeight: active ? 600 : 500,
                  fontFamily: 'inherit',
                  color: 'var(--ink)',
                  background: active ? 'rgba(185,138,22,0.14)' : 'transparent',
                  border: 'none',
                  borderRadius: '9px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'rgba(128,128,128,0.10)' }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
              >
                <CatIcon cat={c} />
                <span>{c.nombre}</span>
                <span style={{ marginLeft: 'auto', fontSize: '12px', color: 'var(--ink)', opacity: 0.45 }}>{c.hint}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// Traduce errores de la base de datos a algo que un dueño entienda.
function mensajeAmigable(error) {
  const t = `${error?.code || ''} ${error?.message || ''}`.toLowerCase()
  if (t.includes('23505') || t.includes('duplicate')) {
    if (t.includes('slug')) return 'esa dirección ya la usa otro negocio. Toca "Cambiar" y prueba otra (por ejemplo, agrega tu colonia).'
  }
  if (t.includes('network') || t.includes('fetch')) return 'no hay conexión. Revisa tu internet e intenta de nuevo.'
  return 'no pudimos guardar. Intenta de nuevo y, si sigue, escríbenos con el botón de ayuda.'
}

export default function BusinessForm({ business, userId, adicional }) {
  const [name, setName] = useState(business?.name || '')
  const [description, setDescription] = useState(business?.description || '')
  const [category, setCategory] = useState(business?.category || '')
  const [giro, setGiro] = useState(business?.giro || '')
  const [precio, setPrecio] = useState(business?.precio_desde ? String(business.precio_desde) : '')
  const [slug, setSlug] = useState(business?.slug || '')
  // Mientras el dueño no edite la dirección a mano, se genera sola del nombre.
  const [slugManual, setSlugManual] = useState(!!business?.slug)
  const [editSlug, setEditSlug] = useState(false)
  const [msg, setMsg] = useState(null)
  const supabase = createClient()
  const router = useRouter()

  async function handleSave() {
    const finalSlug = toSlug(slug || name)
    if (!name.trim()) { setMsg('Error: escribe el nombre de tu negocio.'); return }
    if (!category) { setMsg('Error: elige una categoría para que te encuentren.'); return }
    if (!finalSlug) { setMsg('Error: el nombre necesita al menos una letra o número.'); return }
    setMsg('Guardando...')
    const datos = { name: nombreBonito(name.trim()), description: textoBonito(description), category, giro: giro.trim() || null, precio_desde: parseInt(precio, 10) > 0 ? parseInt(precio, 10) : null, slug: finalSlug, owner_id: userId }
    let error, creado
    if (business) {
      ({ error } = await supabase
        .from('businesses')
        .update(datos)
        .eq('id', business.id))
    } else {
      ({ data: creado, error } = await supabase
        .from('businesses')
        .insert(datos)
        .select('id')
        .single())
    }
    if (error) {
      setMsg('Error: ' + mensajeAmigable(error))
    } else {
      if (!business) registrarPaso('ficha')
      // Segundo negocio en adelante: abre el panel de la ficha recién creada.
      if (adicional) { router.push(`/dashboard?negocio=${creado.id}`); return }
      setSlug(finalSlug)
      setName(datos.name)
      setDescription(datos.description)
      setMsg(business ? 'Guardado correctamente.' : '¡Listo! Tu negocio quedó creado. Sigue con el paso 2: WhatsApp y ubicación.')
      // Refresca el server component para que aparezcan (al crear) o se
      // actualicen las demás secciones del panel sin recargar a mano.
      router.refresh()
    }
  }

  return (
    <div>
      <h2 style={{
        fontFamily: "'Cormorant Garamond', Georgia, serif",
        fontSize: '24px',
        fontWeight: 400,
        color: 'var(--ink)',
        margin: '0 0 20px',
      }}>
        {business ? 'Editar negocio' : adicional ? 'Agregar otro negocio' : 'Crear negocio'}
      </h2>

      <label style={labelStyle}>Nombre</label>
      <input
        value={name}
        onChange={(e) => { setName(e.target.value); if (!slugManual) setSlug(toSlug(e.target.value)) }}
        style={{ ...inputStyle, marginBottom: '18px' }}
      />

      <label style={labelStyle}>Descripción</label>
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
        placeholder="Cuenta en una o dos líneas qué hace especial a tu negocio. Ej. Hospedaje con encanto en el corazón de Malinalco, casa restaurada con vista al cerro."
        style={{ ...inputStyle, marginBottom: '18px', resize: 'vertical', minHeight: '80px', lineHeight: 1.5 }}
      />

      <label style={labelStyle}>Categoría</label>
      <CategorySelect value={category} onChange={setCategory} />

      <label style={labelStyle}>Giro (opcional)</label>
      <input
        value={giro}
        onChange={(e) => setGiro(e.target.value.slice(0, 40))}
        placeholder="Ej. Carnicería, Barbería, Mezcalería, Jardín para bodas"
        style={inputStyle}
      />
      <p style={helpStyle}>Lo que eres exactamente. Aparece junto a tu categoría y hace que te encuentren cuando buscan esa palabra.</p>

      <label style={labelStyle}>Precio desde (opcional, MXN)</label>
      <input
        inputMode="numeric"
        value={precio}
        onChange={(e) => setPrecio(e.target.value.replace(/\D/g, '').slice(0, 6))}
        placeholder="Ej. 1500 (la noche, el platillo, el tour)"
        style={inputStyle}
      />
      <p style={helpStyle}>El turista decide más rápido cuando ve un precio. Sale destacado en tu ficha junto al botón de WhatsApp.</p>

      <p style={helpStyle}>
        Tu ficha vivirá en:{' '}
        <span style={{ color: 'var(--verde)', fontWeight: 600, wordBreak: 'break-all' }}>
          enmalinalco.com/negocio/{toSlug(slug || name) || 'tu-negocio'}
        </span>{' '}
        {!editSlug && (
          <button type="button" onClick={() => setEditSlug(true)} style={{
            background: 'none', border: 'none', padding: 0, color: 'var(--oro)', fontWeight: 700, cursor: 'pointer', fontSize: 'inherit',
          }}>Cambiar</button>
        )}
      </p>
      {editSlug && (
        <>
          <label style={labelStyle}>Dirección de tu ficha</label>
          <input
            value={slug}
            onChange={(e) => { setSlugManual(true); setSlug(e.target.value) }}
            onBlur={() => slug && setSlug(toSlug(slug))}
            placeholder="papeleria-la-bugambilia"
            style={inputStyle}
          />
          <p style={helpStyle}>Es el enlace que compartes con tus clientes. Puedes usar letras, números y guiones.</p>
        </>
      )}

      <button onClick={handleSave} style={btnStyle}>
        Guardar
      </button>

      {msg && (
        <p style={{
          marginTop: '14px',
          fontSize: '14px',
          color: msg.startsWith('Error') ? 'var(--terra)' : 'var(--verde)',
        }}>
          {msg}
        </p>
      )}
    </div>
  )
}
