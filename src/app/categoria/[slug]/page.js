import { createClient } from '@/lib/supabaseServer'
import Link from 'next/link'
import { permanentRedirect } from 'next/navigation'
import { getPriority, getBadge } from '@/lib/plans'
import { CATEGORIA_POR_SLUG, slugDeCategoria, buscarCategoria } from '@/lib/categorias'
import PublicShell from '@/app/components/PublicShell'
import { BrandTile } from '@/app/components/BrandIcon'
import { applyVisible } from '@/lib/visibility'
import OpenBadge from '@/app/components/OpenBadge'
import TrackedLink from '@/app/components/TrackedLink'
import { estadoHorario } from '@/lib/hours'
import { ARTICULOS } from '@/lib/articulos'

// Siempre renderizar en el servidor con datos frescos (sin caché estática).
// Evita que fotos/negocios recién publicados aparezcan solo en unos dispositivos.
export const dynamic = 'force-dynamic'
export const revalidate = 0

const SITE_URL = 'https://enmalinalco.com'

// Título y descripción únicos por categoría (antes heredaban el de la home).
export async function generateMetadata({ params }) {
  const { slug } = await params
  const meta = CATEGORIA_POR_SLUG[slug]
  const nombre = meta?.nombre || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  // Si la categoría define un título/descripción optimizados para la SERP
  // (ver src/lib/categorias.js), se usan tal cual; si no, se arma uno por defecto.
  const title = meta?.seoTitle || `${nombre} en Malinalco — Guía y Directorio`
  const description =
    meta?.seoDescription ||
    meta?.descripcion ||
    `${nombre} en Malinalco, Pueblo Mágico del Estado de México. Encuéntralos en la guía En Malinalco.`
  const url = `${SITE_URL}/categoria/${slug}`

  return {
    title,
    description,
    alternates: { canonical: `/categoria/${slug}` },
    openGraph: {
      type: 'website',
      url,
      siteName: 'enmalinalco.com',
      locale: 'es_MX',
      title,
      description,
    },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function CategoriaPage({ params }) {
  const { slug } = await params
  // Slugs viejos o inventados (p. ej. "ecoturismo-aventura") no deben vivir
  // como páginas vacías: 308 a la categoría real más parecida, o al directorio.
  if (!CATEGORIA_POR_SLUG[slug]) {
    const destino = buscarCategoria(slug.replace(/-/g, ' ')) || buscarCategoria(slug.split('-')[0])
    permanentRedirect(destino ? `/categoria/${destino.slug}` : '/directorio')
  }
  const supabase = await createClient()

  // Traer todos los negocios visibles (activos o en periodo de gracia) y
  // filtrar por slug de categoría en código
  const { data: all } = await applyVisible(
    supabase.from('businesses').select('*')
  )

  const businesses = (all || []).filter((b) => slugDeCategoria(b.category) === slug)
    .sort((a, b) => getPriority(b.plan) - getPriority(a.plan))

  // Primera foto de cada negocio (la de menor sort_order) para la miniatura
  const firstPhoto = {}
  const ids = businesses.map((b) => b.id)
  if (ids.length) {
    const { data: photos } = await supabase
      .from('business_photos')
      .select('business_id,url,sort_order,is_primary')
      .in('business_id', ids)
      .order('is_primary', { ascending: false })
      .order('sort_order')
    // Primera por negocio: la marcada como principal, o la de menor sort_order.
    for (const p of photos || []) {
      if (firstPhoto[p.business_id] === undefined) firstPhoto[p.business_id] = p.url
    }
  }

  // Horarios por negocio, para el indicador "abierto ahora".
  const hoursByBiz = {}
  if (ids.length) {
    const { data: hrs } = await supabase
      .from('business_hours')
      .select('business_id,day_of_week,open_time,close_time,break_start,break_end,is_closed')
      .in('business_id', ids)
    for (const h of hrs || []) (hoursByBiz[h.business_id] ||= []).push(h)
  }

  // Metadatos de la categoría (fuente única de verdad)
  const meta = CATEGORIA_POR_SLUG[slug]

  // Historias del tema. Se enlazan SIEMPRE (no solo con la categoría vacía):
  // así Google entiende que la guía es la que responde "dónde / cuál elegir"
  // y la categoría es el listado, en vez de pelearse la misma búsqueda.
  const guias = ARTICULOS.filter((a) => a.categoriaDirSlug === slug && !a.oculto).slice(0, 3)

  // Nombre legible: del config, o del primer negocio, o derivado del slug
  const categoryName =
    meta?.nombre ||
    (businesses.length > 0
      ? businesses[0].category
      : slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))

  // Datos estructurados: lista de negocios de la categoría + migas de pan.
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${categoryName} en Malinalco`,
    itemListElement: businesses.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/negocio/${b.slug}`,
      name: b.name,
    })),
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Directorio', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: categoryName, item: `${SITE_URL}/categoria/${slug}` },
    ],
  }

  return (
    <PublicShell>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '36px 24px 80px' }}>
      <style>{`
        .cat-back{display:inline-flex;align-items:center;gap:8px;margin-bottom:28px;
          font-size:14px;font-weight:600;color:#DCB24A;text-decoration:none;
          transition:gap .25s ease,color .25s ease}
        .cat-back:hover{gap:12px;color:#EBC66A}
        .cat-card{display:flex;align-items:center;gap:16px;justify-content:space-between;
          border:1px solid rgba(242,237,227,.14);border-radius:14px;padding:16px;
          text-decoration:none;color:inherit;background:rgba(242,237,227,.02);
          transition:border-color .25s ease,background .25s ease,transform .25s ease,box-shadow .25s ease}
        .cat-card:hover{border-color:rgba(220,178,74,.55);background:rgba(220,178,74,.06);
          transform:translateY(-2px);box-shadow:0 10px 30px rgba(0,0,0,.25)}
        .cat-card:focus-visible{outline:2px solid #DCB24A;outline-offset:3px}
        .cat-card-info{min-width:0}
        .cat-thumb{flex:none;width:96px;height:96px;border-radius:10px;object-fit:cover;
          background:rgba(242,237,227,.06)}
        .cat-thumb-ph{flex:none;width:96px;height:96px;border-radius:10px;
          display:flex;align-items:center;justify-content:center;font-size:26px;
          background:rgba(242,237,227,.06);color:rgba(242,237,227,.3)}
        .direct-cta{display:flex;align-items:center;gap:16px;flex-wrap:wrap;
          margin:24px 0 4px;padding:18px 20px;border-radius:16px;
          background:linear-gradient(135deg,rgba(28,46,59,.55),rgba(220,178,74,.12));
          border:1px solid rgba(220,178,74,.32)}
        .direct-cta-body{flex:1;min-width:200px}
        .direct-cta-eyebrow{font-size:11px;font-weight:700;letter-spacing:.12em;
          text-transform:uppercase;color:#DCB24A;margin:0 0 4px}
        .direct-cta-title{font-size:15px;font-weight:700;color:#F6F0E0;margin:0 0 3px;line-height:1.25}
        .direct-cta-sub{font-size:13px;color:rgba(242,237,227,.68);margin:0;line-height:1.5}
        .direct-cta-btn{flex:none;display:inline-flex;align-items:center;gap:8px;
          background:#DCB24A;color:#1C2E3B;font-weight:800;font-size:13.5px;
          padding:11px 20px;border-radius:9999px;text-decoration:none;white-space:nowrap;
          transition:transform .2s ease,box-shadow .2s ease}
        .direct-cta-btn:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(220,178,74,.3)}
      `}</style>

      <Link href="/#categorias" className="cat-back">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        Volver al directorio
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '0 0 10px' }}>
        {meta?.svg && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 52, height: 52, borderRadius: 14, flexShrink: 0,
            background: meta.color, color: '#EFE7D0',
            boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
          }}>
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
              dangerouslySetInnerHTML={{ __html: meta.svg }} />
          </span>
        )}
        <h1 style={{
          margin: 0,
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: 'clamp(30px, 7vw, 44px)', fontWeight: 500, color: '#F6F0E0', lineHeight: 1.08,
        }}>
          {categoryName}
        </h1>
      </div>
      {meta?.descripcion && (
        <p style={{ color: 'rgba(242,237,227,.78)', margin: '0 0 6px', maxWidth: '58ch', lineHeight: 1.6 }}>
          {meta.descripcion}
        </p>
      )}
      {businesses.length > 0 && (
        <p style={{ color: '#DCB24A', margin: 0, fontSize: 13, fontWeight: 600, letterSpacing: '0.04em' }}>
          {businesses.length} {businesses.length === 1 ? 'negocio' : 'negocios'}
        </p>
      )}

      {/* CTA de reserva directa: solo en Hospedaje (alta intención de compra).
          El enlace lleva UTMs para que GA4 atribuya las visitas a canteraycalma.com. */}
      {slug === 'hospedaje' && (
        <div className="direct-cta">
          <div className="direct-cta-body">
            <p className="direct-cta-eyebrow">Reserva directa</p>
            <p className="direct-cta-title">¿Buscas hospedaje con encanto en Malinalco?</p>
            <p className="direct-cta-sub">Casas y estancias boutique con atención personal y el mejor precio reservando directo —sin intermediarios.</p>
          </div>
          <TrackedLink
            className="direct-cta-btn"
            href="https://canteraycalma.com/?utm_source=enmalinalco&utm_medium=referral&utm_campaign=hospedaje_directorio"
            target="_blank"
            rel="noopener"
            event="reserva_directa_click"
            eventParams={{ origen: 'categoria_hospedaje' }}
          >
            Ver y reservar →
          </TrackedLink>
        </div>
      )}

      {businesses.length === 0 && (() => {
        // Categoría vacía: nunca un callejón sin salida. Al turista le damos
        // las historias del tema; al dueño, la invitación a ser el primero.
        return (
          <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {guias.length > 0 && (
              <div>
                <p style={{ color: 'rgba(242,237,227,.75)', margin: '0 0 12px' }}>
                  Mientras sumamos negocios aquí, estas guías escritas por locales te ayudan a decidir:
                </p>
                {guias.map((a) => (
                  <Link key={a.slug} href={`/historias/${a.slug}`} style={{
                    display: 'block', padding: '14px 16px', marginBottom: 10, borderRadius: 12,
                    border: '1px solid rgba(242,237,227,.14)', color: '#F6F0E0', textDecoration: 'none',
                  }}>
                    <span style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: '#DCB24A' }}>{a.categoria}</span>
                    <span style={{ display: 'block', marginTop: 4, fontWeight: 600 }}>{a.titulo} →</span>
                  </Link>
                ))}
              </div>
            )}
            <div style={{ padding: '16px 18px', borderRadius: 12, border: '1px dashed rgba(220,178,74,.5)', background: 'rgba(220,178,74,.06)' }}>
              <strong style={{ color: '#F6F0E0' }}>¿Tienes un negocio de este giro en Malinalco?</strong>
              <p style={{ color: 'rgba(242,237,227,.75)', margin: '6px 0 10px', lineHeight: 1.5 }}>
                Esta categoría está libre: sé el primero que ven los visitantes cuando buscan aquí.
              </p>
              <Link href="/#negocios" style={{ color: '#DCB24A', fontWeight: 700, textDecoration: 'none' }}>Registra tu negocio →</Link>
            </div>
            <Link href="/directorio" style={{ color: 'rgba(242,237,227,.7)', fontSize: 14 }}>Ver todo el directorio</Link>
          </div>
        )
      })()}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 24 }}>
        {businesses.map((b) => (
          <Link key={b.id} href={`/negocio/${b.slug}?ref=categoria:${slug}`} className="cat-card">
            <div className="cat-card-info">
              <strong>{b.name}</strong>
              {getBadge(b.plan) && (
                <span style={{ marginLeft: 8, fontSize: 12, background: '#C59B1C', color: '#fff', padding: '2px 8px', borderRadius: 999 }}>
                  {getBadge(b.plan)}
                </span>
              )}
              {b.giro && <div style={{ marginTop: 4, fontSize: 13, color: '#DCB24A' }}>{b.giro}</div>}
              {(() => {
                const e = estadoHorario(hoursByBiz[b.id] || [])
                return e.label ? <div style={{ marginTop: 6 }}><OpenBadge estado={e} size="sm" /></div> : null
              })()}
              {b.address && (
                <div style={{ color: 'rgba(242,237,227,.55)', fontSize: 14, marginTop: 4 }}>📍 {b.address}</div>
              )}
              {(() => {
                // Íconos de lo que el visitante encontrará adentro (según plan).
                const social = getPriority(b.plan) >= 2
                const brands = []
                if (b.whatsapp) brands.push('whatsapp')
                if (b.instagram && social) brands.push('instagram')
                if (b.facebook && social) brands.push('facebook')
                if (b.maps_url || (b.lat && b.lng)) brands.push('maps')
                if (!brands.length) return null
                return (
                  <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                    {brands.map((br) => <BrandTile key={br} brand={br} size={24} />)}
                  </div>
                )
              })()}
            </div>
            {firstPhoto[b.id] ? (
              <img className="cat-thumb" src={firstPhoto[b.id]} alt={b.name} />
            ) : (
              <div className="cat-thumb-ph" aria-hidden="true">🏛️</div>
            )}
          </Link>
        ))}
      </div>

      {businesses.length > 0 && guias.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <p style={{ color: 'rgba(242,237,227,.75)', margin: '0 0 12px' }}>
            ¿Aún no decides? Estas guías escritas por locales te ayudan a elegir:
          </p>
          {guias.map((a) => (
            <Link key={a.slug} href={`/historias/${a.slug}`} style={{
              display: 'block', padding: '14px 16px', marginBottom: 10, borderRadius: 12,
              border: '1px solid rgba(242,237,227,.14)', color: '#F6F0E0', textDecoration: 'none',
            }}>
              <span style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: '#DCB24A' }}>{a.categoria}</span>
              <span style={{ display: 'block', marginTop: 4, fontWeight: 600 }}>{a.titulo} →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
    </PublicShell>
  )
}
