'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabaseBrowser'
import { FAQ_MAX, LARGO_PREGUNTA, LARGO_RESPUESTA, leerFaq, sugerenciasFaq } from '@/lib/faq'
import PreguntasFicha from '@/app/components/PreguntasFicha'

let serie = 0
const fila = (p = '', r = '', ej = '') => ({ id: ++serie, p, r, ej })
const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

export default function FaqForm({ business }) {
  const [filas, setFilas] = useState(() => leerFaq(business.faq).map((x) => fila(x.p, x.r)))
  const [msg, setMsg] = useState(null)
  const [sucio, setSucio] = useState(false)
  const [guardando, setGuardando] = useState(false)

  const lleno = filas.length >= FAQ_MAX
  const ideas = sugerenciasFaq(business.category).filter(([p]) => !filas.some((f) => igual(f.p, p)))

  function cambiar(nuevas) {
    setFilas(nuevas)
    setSucio(true)
    setMsg(null)
  }
  const editar = (id, campo, valor) => cambiar(filas.map((f) => (f.id === id ? { ...f, [campo]: valor } : f)))
  function subir(i) {
    const n = [...filas]
    ;[n[i - 1], n[i]] = [n[i], n[i - 1]]
    cambiar(n)
  }
  function agregar(p, ej) {
    const nueva = fila(p, '', ej)
    cambiar([...filas, nueva])
    // La fila aparece al siguiente pintado; ahí llevamos el cursor a lo que falta escribir.
    setTimeout(() => document.getElementById(`faq-${p ? 'r' : 'p'}-${nueva.id}`)?.focus(), 0)
  }

  async function guardar() {
    const usadas = filas.filter((f) => f.p.trim() || f.r.trim())
    const coja = usadas.find((f) => !f.p.trim() || !f.r.trim())
    if (coja) {
      setMsg(coja.p.trim() ? `Error: falta la respuesta de “${coja.p.trim()}”.` : 'Error: hay una respuesta sin pregunta.')
      document.getElementById(`faq-${coja.p.trim() ? 'r' : 'p'}-${coja.id}`)?.focus()
      return
    }
    setGuardando(true)
    setMsg('Guardando...')
    const { data, error } = await createClient()
      .from('businesses')
      .update({ faq: usadas.map((f) => ({ p: f.p.trim(), r: f.r.trim() })) })
      .eq('id', business.id)
      .select('id')
    setGuardando(false)
    if (error || !data?.length) {
      setMsg('Error: no se pudieron guardar tus preguntas. Recarga la página e inténtalo de nuevo.')
      return
    }
    setFilas(usadas)
    setSucio(false)
    setMsg(usadas.length ? 'Preguntas guardadas. Ya salen en tu ficha.' : 'Guardado. Tu ficha ya no muestra preguntas.')
  }

  return (
    <div className="fq">
      <style>{CSS}</style>
      <h2>Preguntas frecuentes</h2>
      <p className="fq-intro">
        Contesta aquí lo que siempre te preguntan por WhatsApp. Tu cliente lo lee en tu ficha y te escribe ya decidido.
      </p>

      {filas.map((f, i) => (
        <fieldset key={f.id}>
          <legend>Pregunta {i + 1}</legend>
          <div className="fq-acc">
            {i > 0 && <button type="button" onClick={() => subir(i)} aria-label={`Subir la pregunta ${i + 1}`}>↑ Subir</button>}
            <button type="button" onClick={() => cambiar(filas.filter((x) => x.id !== f.id))} aria-label={`Quitar la pregunta ${i + 1}`}>Quitar</button>
          </div>
          <input id={`faq-p-${f.id}`} aria-label={`Pregunta ${i + 1}`} value={f.p} maxLength={LARGO_PREGUNTA}
            placeholder="¿Qué te preguntan seguido?" onChange={(e) => editar(f.id, 'p', e.target.value)} />
          <textarea id={`faq-r-${f.id}`} aria-label={`Respuesta ${i + 1}`} value={f.r} maxLength={LARGO_RESPUESTA} rows={3}
            placeholder={f.ej || 'Tu respuesta, corta y clara'} onChange={(e) => editar(f.id, 'r', e.target.value)} />
          {f.r.length > LARGO_RESPUESTA - 100 && <small>{f.r.length} de {LARGO_RESPUESTA} letras</small>}
        </fieldset>
      ))}

      {lleno ? (
        <p className="fq-tope">Llegaste a {FAQ_MAX} preguntas, el máximo. Quita una para agregar otra.</p>
      ) : (
        <div className="fq-ideas">
          <p>{filas.length ? 'Agrega otra:' : 'Empieza con una de estas:'}</p>
          <div>
            {ideas.map(([p, ej]) => <button key={p} type="button" onClick={() => agregar(p, ej)}>+ {p}</button>)}
            <button type="button" className="fq-propia" onClick={() => agregar('', '')}>+ Escribir la mía</button>
          </div>
        </div>
      )}

      {leerFaq(filas).length > 0 && (
        <div className="fq-vista">
          <p>Así lo verá tu cliente (tócalo):</p>
          <PreguntasFicha items={leerFaq(filas)} nombre={business.name} nota="Vista previa de tu ficha" />
        </div>
      )}

      {(filas.length > 0 || sucio) && (
        <button type="button" className="fq-guardar" onClick={guardar} disabled={guardando}>Guardar preguntas</button>
      )}
      {sucio && !msg && <p className="fq-msg">Tienes cambios sin guardar.</p>}
      {msg && <p className="fq-msg" role="status" style={{ color: msg.startsWith('Error') ? 'var(--terra)' : 'var(--verde)' }}>{msg}</p>}
    </div>
  )
}

const CSS = `
.fq>h2{margin:0 0 6px;font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;font-weight:400;color:var(--ink)}
.fq-intro{margin:0 0 22px;font-size:13.5px;line-height:1.55;color:var(--ink);opacity:.7}
.fq fieldset{position:relative;margin:0 0 14px;padding:14px 16px 16px;border:1.5px solid rgba(128,128,128,.22);border-radius:14px;min-width:0}
.fq legend{float:left;padding:0;font-size:13px;font-weight:700;line-height:32px;color:var(--ink);opacity:.7}
.fq-acc{display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px}
.fq-acc button{min-height:32px;padding:0 12px;border:1px solid rgba(37,32,26,.22);border-radius:999px;background:none;font:inherit;font-size:12.5px;font-weight:600;color:var(--ink);cursor:pointer}
.fq input,.fq textarea{display:block;clear:both;width:100%;padding:12px 14px;font:inherit;font-size:16px;color:var(--ink);background:var(--parch);border:1.5px solid rgba(128,128,128,.25);border-radius:10px;outline:none}
.fq input{margin-bottom:8px;font-weight:600}.fq textarea{resize:vertical;line-height:1.5}
.fq input:focus,.fq textarea:focus{border-color:var(--oro)}
.fq button:focus-visible{outline:3px solid var(--oro);outline-offset:2px}
.fq fieldset small{display:block;margin-top:5px;font-size:12px;color:var(--ink);opacity:.7}
.fq-ideas p,.fq-vista>p,.fq-tope{margin:18px 0 10px;font-size:13.5px;font-weight:600;color:var(--ink);opacity:.8}
.fq-ideas div{display:flex;flex-wrap:wrap;gap:8px}
.fq-ideas button{min-height:40px;padding:8px 14px;border:1px solid rgba(58,107,71,.4);border-radius:999px;background:rgba(58,107,71,.07);font:inherit;font-size:13.5px;font-weight:600;color:var(--selva);text-align:left;cursor:pointer}
.fq-ideas .fq-propia{border-style:dashed;border-color:var(--oro);background:none;color:var(--ink)}
.fq-vista .pf-btn{margin-top:0}
.fq-guardar{margin-top:20px;padding:12px 28px;border:0;border-radius:9999px;background:var(--ink);color:var(--parch);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.fq-guardar:disabled{opacity:.6;cursor:wait}
.fq-msg{margin:14px 0 0;font-size:14px;color:var(--ink)}
`
