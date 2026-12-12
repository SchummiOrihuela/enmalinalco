'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabaseBrowser'
import { applyVisible } from '@/lib/visibility'
import { getBadge, getPriority } from '@/lib/plans'

// Bloque "destacados" de una historia: negocios CON PLAN ACTIVO de las
// categorías indicadas (con insignia y enlace a su ficha) + CTA para que otros
// negocios se sumen. La historia sigue siendo editorial y sin patrocinios; este
// bloque va aparte y dice claramente qué es. Nunca muestra datos de contacto:
// eso vive en la ficha. Se carga en el cliente para que la página siga estática.
export default function DestacadosCategoria({ categorias = [], articleSlug, titulo, texto }) {
  const [negocios, setNegocios] = useState([])
  const clave = categorias.join('|')

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const supabase = createClient()
        const { data } = await applyVisible(
          supabase.from('businesses').select('id,name,slug,category,giro,plan,is_active,grace_until').in('category', clave.split('|'))
        )
        const lista = (data || []).sort((a, b) => getPriority(b.plan) - getPriority(a.plan)).slice(0, 6)
        if (!lista.length) { if (vivo) setNegocios([]); return }
        const { data: fotos } = await supabase
          .from('business_photos')
          .select('business_id,url,sort_order,is_primary')
          .in('business_id', lista.map((b) => b.id))
          .order('is_primary', { ascending: false })
          .order('sort_order')
        const foto = {}
        for (const f of fotos || []) if (foto[f.business_id] === undefined) foto[f.business_id] = f.url
        if (vivo) setNegocios(lista.map((b) => ({ ...b, foto: foto[b.id] || null, badge: getBadge(b.plan) })))
      } catch {
        if (vivo) setNegocios([])
      }
    })()
    return () => { vivo = false }
  }, [clave])

  return (
    <div className="dc">
      <style>{`
        .dc{margin:34px 0}
        .dc-eye{font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#DCB24A;margin:0 0 4px}
        .dc-h{font-family:'Cormorant Garamond',Georgia,serif;font-size:26px;font-weight:500;color:#F6F0E0;margin:0 0 14px}
        .dc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-bottom:18px}
        .dc-card{display:block;text-decoration:none;background:#F5ECD7;border-radius:16px;overflow:hidden;
          border:1.5px solid rgba(220,178,74,.65);box-shadow:0 10px 30px rgba(0,0,0,.16);transition:transform .2s ease,box-shadow .2s ease}
        .dc-card:hover{transform:translateY(-3px);box-shadow:0 16px 36px rgba(0,0,0,.22)}
        .dc-img{width:100%;height:120px;object-fit:cover;display:block;background:#1C3B28}
        .dc-ph{height:120px;background:linear-gradient(135deg,#1C3B28,#2E5A3C)}
        .dc-body{padding:12px 14px 14px}
        .dc-badge{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7A5A12;
          background:linear-gradient(180deg,#F3DE9A,#DCB24A);padding:3px 8px;border-radius:999px;margin-bottom:6px}
        .dc-name{font-weight:800;font-size:16px;color:#1C3B28;line-height:1.2}
        .dc-giro{font-size:12.5px;color:#8A6D2F;margin-top:2px}
        .dc-go{display:block;margin-top:10px;font-size:13px;font-weight:800;color:#1C3B28}
        .dc-cta{background:radial-gradient(120% 140% at 100% 0%,rgba(220,178,74,.18),transparent 55%),linear-gradient(135deg,#1C3B28,#142A1D);
          border:1px solid rgba(220,178,74,.4);border-radius:18px;padding:28px;text-align:center}
        .dc-cta-h{font-family:'Cormorant Garamond',Georgia,serif;font-size:27px;font-weight:500;color:#F6F0E0;margin:0 0 10px}
        .dc-cta-p{font-size:15.5px;line-height:1.6;color:rgba(242,237,227,.82);margin:0 auto 20px;max-width:54ch}
        .dc-cta-btn{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;
          font-weight:800;font-size:15px;padding:12px 24px;border-radius:9999px;text-decoration:none;transition:transform .2s ease,box-shadow .2s ease}
        .dc-cta-btn:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(220,178,74,.3)}
      `}</style>

      {negocios.length > 0 && (
        <section aria-label="Negocios con ficha verificada">
          <p className="dc-eye">Con ficha verificada en En Malinalco</p>
          <h3 className="dc-h">Reserva directo con ellos</h3>
          <div className="dc-grid">
            {negocios.map((b) => (
              <Link key={b.id} href={`/negocio/${b.slug}?ref=historia:${articleSlug}`} className="dc-card">
                {b.foto ? <img src={b.foto} alt="" className="dc-img" loading="lazy" /> : <div className="dc-ph" />}
                <div className="dc-body">
                  {b.badge && <span className="dc-badge">✦ {b.badge}</span>}
                  <div className="dc-name">{b.name}</div>
                  <div className="dc-giro">{b.giro || b.category}</div>
                  <span className="dc-go">Ver ficha, horario y contacto →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <aside className="dc-cta">
        <h3 className="dc-cta-h">{titulo || '¿Tu restaurante aquí?'}</h3>
        <p className="dc-cta-p">{texto}</p>
        <Link href="/#negocios" className="dc-cta-btn">
          Quiero aparecer aquí
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </Link>
      </aside>
    </div>
  )
}
