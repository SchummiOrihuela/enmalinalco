'use client'

import { useRef, useState } from 'react'
import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { createClient } from '@/lib/supabaseBrowser'
import { getMaxPhotos, PLANS } from '@/lib/plans'
import { prepararFoto } from '@/lib/prepararFoto'

// Sugerencia del siguiente plan cuando el negocio llena sus fotos.
const NEXT_PLAN = { malinalli: 'cuauhtli', cuauhtli: 'ocelotl' }

// Botón-ícono cuadrado (flechas de reordenar).
function IconBtn({ children, label, disabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '28px',
        height: '28px',
        borderRadius: '7px',
        border: '1px solid rgba(128,128,128,0.2)',
        background: 'var(--parch)',
        color: 'var(--ink)',
        opacity: disabled ? 0.3 : 0.85,
        cursor: disabled ? 'default' : 'pointer',
        flexShrink: 0,
      }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </button>
  )
}

const h2Style = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
  fontSize: '24px',
  fontWeight: 400,
  color: 'var(--ink)',
  margin: 0,
}

const counterStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '3px 12px',
  fontSize: '13px',
  fontWeight: 600,
  color: 'var(--ink)',
  background: 'var(--parch)',
  border: '1.5px solid rgba(128,128,128,0.2)',
  borderRadius: '9999px',
}

// Tarjeta de una foto. Se arrastra desde la imagen; las flechas siguen para teclado.
function FotoCard({ p, idx, total, onMove, onPrimary, onDelete }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: p.id })
  return (
    <div ref={setNodeRef} data-foto={p.id} style={{
      position: 'relative',
      transform: CSS.Transform.toString(transform),
      transition,
      zIndex: isDragging ? 5 : 'auto',
      width: 148,
      borderRadius: '12px',
      overflow: 'hidden',
      background: 'var(--surf)',
      border: p.is_primary ? '1.5px solid var(--oro)' : '1px solid rgba(128,128,128,0.18)',
      boxShadow: isDragging ? '0 10px 28px rgba(0,0,0,0.34)' : '0 1px 4px rgba(0,0,0,0.14)',
    }}>
      <div {...listeners} title="Arrastra para cambiar el orden" style={{
        position: 'relative', width: '100%', height: 108,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'manipulation', userSelect: 'none',
        WebkitUserSelect: 'none', WebkitTouchCallout: 'none',
      }}>
        <img
          src={p.url}
          alt=""
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        {p.is_primary && (
          <span style={{
            position: 'absolute',
            top: 6,
            left: 6,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '2px 8px',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            color: 'var(--ink)',
            background: 'var(--oro, #C59B1C)',
            borderRadius: '9999px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          }}>
            ★ Principal
          </span>
        )}
      </div>

      {/* Barra de orden: mover ◀ ▶ y hacer principal ★ */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '4px',
        padding: '6px 4px',
        borderTop: '1px solid rgba(128,128,128,0.14)',
      }}>
        <IconBtn label="Mover a la izquierda" disabled={idx === 0} onClick={() => onMove(p.id, -1)}>
          <polyline points="15 18 9 12 15 6" />
        </IconBtn>
        <button
          onClick={() => onPrimary(p.id)}
          disabled={p.is_primary}
          title="Hacer principal"
          style={{
            flex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            padding: '5px 0',
            fontSize: '11.5px',
            fontWeight: 600,
            fontFamily: 'inherit',
            color: p.is_primary ? 'var(--oro)' : 'var(--ink)',
            opacity: p.is_primary ? 0.55 : 0.85,
            background: 'transparent',
            border: 'none',
            borderRadius: '7px',
            cursor: p.is_primary ? 'default' : 'pointer',
          }}
        >
          {p.is_primary ? '★ Principal' : '☆ Principal'}
        </button>
        <IconBtn label="Mover a la derecha" disabled={idx === total - 1} onClick={() => onMove(p.id, 1)}>
          <polyline points="9 18 15 12 9 6" />
        </IconBtn>
      </div>

      <button
        onClick={() => onDelete(p.id)}
        style={{
          width: '100%',
          padding: '7px 0',
          fontSize: '12px',
          fontWeight: 600,
          fontFamily: 'inherit',
          color: 'var(--terra)',
          background: 'transparent',
          border: 'none',
          borderTop: '1px solid rgba(128,128,128,0.14)',
          cursor: 'pointer',
        }}
      >
        Borrar
      </button>
    </div>
  )
}

export default function PhotosForm({ businessId, initialPhotos, plan }) {
  const maxPhotos = getMaxPhotos(plan)
  const [photos, setPhotos] = useState(initialPhotos || [])
  const [msg, setMsg] = useState(null) // { texto, ok }
  const [alerta, setAlerta] = useState(null) // ventana flotante: { titulo, texto, lista }
  const [subiendo, setSubiendo] = useState(null) // { n, total } mientras sube
  const supabase = createClient()

  // La lista al día, sin esperar al render: se puede ordenar o borrar mientras otras suben.
  const actual = useRef(initialPhotos || [])
  // Lo que ya está en la base, para guardar solo lo que cambió.
  const guardado = useRef(new Map((initialPhotos || []).map((p) => [p.id, p])))
  const cola = useRef(Promise.resolve())

  // Mouse: arrastra al mover 6 px. Dedo: hay que mantener presionado, para no estorbar el scroll.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  )

  const atLimit = photos.length >= maxPhotos

  function poner(arr) {
    actual.current = arr
    setPhotos(arr)
  }

  // Sube una foto ya elegida. Devuelve null si quedó, o el motivo si no.
  async function subirUna(file, i) {
    const { archivo, ext, error: noSirve } = await prepararFoto(file)
    if (noSirve) return noSirve

    const path = `${businessId}/${Date.now()}-${i}.${ext}`
    const { error: upErr } = await supabase.storage.from('business-photos').upload(path, archivo)
    if (upErr) return 'error al subir: ' + upErr.message

    const { data: pub } = supabase.storage.from('business-photos').getPublicUrl(path)

    // sort_order = (máximo actual) + 1, para que NUNCA choque aunque se haya
    // borrado una foto de en medio (borrar no reindexa los sort_order).
    const fotos = actual.current
    const { data, error } = await supabase
      .from('business_photos')
      .insert({
        business_id: businessId,
        url: pub.publicUrl,
        is_primary: fotos.length === 0,
        sort_order: fotos.length ? Math.max(...fotos.map((p) => p.sort_order ?? 0)) + 1 : 0,
      })
      .select()
    if (error) return 'error al guardar: ' + error.message

    data.forEach((p) => guardado.current.set(p.id, p))
    poner([...actual.current, ...data])
    return null
  }

  async function handleUpload(e) {
    const input = e.target
    const elegidas = [...input.files]
    if (!elegidas.length) return

    const caben = elegidas.slice(0, Math.max(0, maxPhotos - actual.current.length))
    const sobran = elegidas.length - caben.length
    const fallas = []

    setMsg(null)
    // De una en una: respeta el orden en que se eligieron y no satura la señal del celular.
    for (const [i, file] of caben.entries()) {
      setSubiendo({ n: i + 1, total: caben.length })
      let motivo
      try {
        motivo = await subirUna(file, i)
      } catch {
        motivo = 'se cortó la conexión'
      }
      if (motivo) fallas.push(`${file.name}: ${motivo}`)
    }
    setSubiendo(null)
    input.value = ''

    const listas = caben.length - fallas.length
    if (listas) setMsg({ ok: true, texto: listas === 1 ? 'Foto agregada.' : `${listas} fotos agregadas.` })
    if (sobran) {
      fallas.push(`${sobran === 1 ? '1 foto ya no cupo' : `${sobran} fotos ya no cupieron`}: tu plan muestra hasta ${maxPhotos}`)
    }
    if (fallas.length) {
      setAlerta({
        titulo: listas ? 'Algunas fotos no se subieron' : 'No se subió ninguna foto',
        texto: listas ? `Se ${listas === 1 ? 'agregó 1 foto' : `agregaron ${listas} fotos`}. Faltó:` : 'Esto pasó:',
        lista: fallas,
      })
    }
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('business_photos').delete().eq('id', id)
    if (error) { setMsg({ texto: 'Error: ' + error.message }); return }
    guardado.current.delete(id)

    const rest = actual.current.filter((p) => p.id !== id)
    // Si se borró la principal, la primera que queda toma su lugar
    // para que siempre haya exactamente una foto "Principal".
    if (rest.length && !rest.some((p) => p.is_primary)) ordenar(rest)
    else poner(rest)
  }

  // Aplica un orden nuevo: sort_order 0..n, la primera es la principal, y se guarda.
  function ordenar(arr) {
    poner(arr.map((p, i) => ({ ...p, sort_order: i, is_primary: i === 0 })))
    setMsg(null)
    // En fila: dos cambios seguidos no se pisan, y cada turno guarda el orden más reciente.
    cola.current = cola.current.then(async () => {
      const cambios = actual.current.filter((p) => {
        const g = guardado.current.get(p.id)
        return g && (g.sort_order !== p.sort_order || g.is_primary !== p.is_primary)
      })
      const res = await Promise.all(cambios.map(async (p) => {
        const { error } = await supabase
          .from('business_photos')
          .update({ sort_order: p.sort_order, is_primary: p.is_primary })
          .eq('id', p.id)
        if (!error && guardado.current.has(p.id)) guardado.current.set(p.id, p)
        return error
      }))
      const error = res.find(Boolean)
      if (error) setMsg({ texto: 'Error al guardar el orden: ' + error.message })
    }).catch(() => setMsg({ texto: 'No se guardó el orden: revisa tu conexión y vuelve a mover la foto.' }))
  }

  function mover(desde, hasta) {
    const n = actual.current.length
    if (desde < 0 || hasta < 0 || hasta >= n || desde === hasta) return
    ordenar(arrayMove(actual.current, desde, hasta))
  }

  const lugar = (id) => actual.current.findIndex((p) => p.id === id)
  const move = (id, dir) => mover(lugar(id), lugar(id) + dir)
  const makePrimary = (id) => mover(lugar(id), 0)

  // Lo que oye un lector de pantalla al arrastrar (la librería lo trae en inglés).
  const avisos = {
    onDragStart: () => 'Foto tomada.',
    onDragOver: ({ over }) => over ? `Lugar ${lugar(over.id) + 1} de ${photos.length}.` : undefined,
    onDragEnd: () => 'Foto colocada.',
    onDragCancel: () => 'Sin cambios.',
  }

  function handleDragEnd({ active, over }) {
    if (over) mover(lugar(active.id), lugar(over.id))
  }

  return (
    <div>
      {/* Encabezado con contador */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '6px' }}>
        <h2 style={h2Style}>Fotos</h2>
        <span style={counterStyle}>{photos.length} / {maxPhotos}</span>
      </div>
      <p style={{ fontSize: '13px', color: 'var(--ink)', opacity: 0.55, margin: '0 0 20px' }}>
        Elige varias a la vez (JPG, PNG o WEBP); si pesan mucho, las ajustamos solas. Para ordenarlas, arrastra cada foto a su lugar (en celular, mantenla presionada y muévela). La primera es la principal: la portada de tu ficha y la que se ve en el directorio.
      </p>

      {/* Grid de fotos */}
      {photos.length === 0 ? (
        <div style={{
          padding: '28px',
          textAlign: 'center',
          fontSize: '14px',
          color: 'var(--ink)',
          opacity: 0.5,
          background: 'var(--parch)',
          border: '1.5px dashed rgba(128,128,128,0.28)',
          borderRadius: '12px',
          marginBottom: '20px',
        }}>
          Aún no has subido fotos.
        </div>
      ) : (
        <DndContext id="fotos" sensors={sensors} collisionDetection={closestCenter}
          onDragEnd={handleDragEnd} accessibility={{ announcements: avisos }}>
        <SortableContext items={photos.map((p) => p.id)} strategy={rectSortingStrategy}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          {photos.map((p, idx) => (
            <FotoCard
              key={p.id}
              p={p}
              idx={idx}
              total={photos.length}
              onMove={move}
              onPrimary={makePrimary}
              onDelete={handleDelete}
            />
          ))}
        </div>
        </SortableContext>
        </DndContext>
      )}

      {/* Uploader — o mensaje cálido de límite con sugerencia de plan */}
      {atLimit && !subiendo ? (
        <div style={{
          padding: '18px 20px',
          background: 'linear-gradient(135deg, rgba(220,178,74,0.14), rgba(220,178,74,0.04))',
          border: '1px solid rgba(220,178,74,0.28)',
          borderRadius: '14px',
        }}>
          <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink)', margin: '0 0 4px' }}>
            ¡Llenaste tus {maxPhotos} fotos! 🎉
          </p>
          {NEXT_PLAN[plan || 'malinalli'] ? (
            <p style={{ fontSize: '13.5px', lineHeight: 1.55, color: 'var(--ink)', opacity: 0.7, margin: 0 }}>
              Cada plan tiene su galería para que tu ficha cargue rápida y se vea impecable. Con{' '}
              <strong style={{ color: 'var(--oro)' }}>{PLANS[NEXT_PLAN[plan || 'malinalli']].name}</strong>{' '}
              subes hasta <strong>{PLANS[NEXT_PLAN[plan || 'malinalli']].maxPhotos} fotos</strong> y muestras tu negocio en grande.
              {' '}Cámbialo abajo, en <em>Tu suscripción</em>. Si quieres cambiar alguna, borra una y sube otra.
            </p>
          ) : (
            <p style={{ fontSize: '13.5px', lineHeight: 1.55, color: 'var(--ink)', opacity: 0.7, margin: 0 }}>
              Estás en el plan más completo — ya muestras tu negocio en grande. Para cambiar una foto, borra una y sube otra.
            </p>
          )}
        </div>
      ) : (
        <label style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 26px',
          fontSize: '15px',
          fontWeight: 600,
          fontFamily: 'inherit',
          color: 'var(--parch)',
          background: 'var(--ink)',
          border: 'none',
          borderRadius: '9999px',
          cursor: subiendo ? 'not-allowed' : 'pointer',
          opacity: subiendo ? 0.6 : 1,
          transition: 'opacity .2s ease',
        }}>
          <span role="status">
            {!subiendo ? '＋ Subir fotos' : subiendo.total === 1 ? 'Subiendo…' : `Subiendo ${subiendo.n} de ${subiendo.total}…`}
          </span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleUpload}
            disabled={!!subiendo}
            style={{ display: 'none' }}
          />
        </label>
      )}

      {msg && (
        <p style={{ marginTop: '14px', fontSize: '14px', color: msg.ok ? 'var(--verde)' : 'var(--terra)' }}>
          {msg.texto}
        </p>
      )}

      {/* Ventana flotante: fotos que no se pudieron subir y por qué. */}
      {alerta && (
        <div
          onClick={() => setAlerta(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '20px',
            background: 'rgba(20,28,22,0.55)',
            backdropFilter: 'blur(2px)',
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 400,
              background: 'var(--surf, #F7F1E4)',
              borderRadius: '16px',
              padding: '26px 24px 22px',
              boxShadow: '0 12px 40px rgba(0,0,0,0.32)',
              textAlign: 'center',
            }}
          >
            <div style={{
              width: 46, height: 46, margin: '0 auto 14px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: '50%', background: 'rgba(193,74,58,0.12)',
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--terra)"
                strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <h3 style={{
              margin: '0 0 8px',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: '22px', fontWeight: 500, color: 'var(--ink)',
            }}>
              {alerta.titulo}
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: '14px', lineHeight: 1.55, color: 'var(--ink)', opacity: 0.78 }}>
              {alerta.texto}
            </p>
            <ul style={{
              margin: '-8px 0 20px', padding: 0, listStyle: 'none', maxHeight: '38vh', overflowY: 'auto',
              textAlign: 'left', fontSize: '13.5px', lineHeight: 1.5, color: 'var(--ink)', overflowWrap: 'anywhere',
            }}>
              {alerta.lista.map((t, i) => <li key={i} style={{ padding: '4px 0' }}>• {t}</li>)}
            </ul>
            <button
              type="button"
              onClick={() => setAlerta(null)}
              style={{
                padding: '11px 30px',
                fontSize: '15px', fontWeight: 600, fontFamily: 'inherit',
                color: 'var(--parch)', background: 'var(--ink)',
                border: 'none', borderRadius: '9999px', cursor: 'pointer',
              }}
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
