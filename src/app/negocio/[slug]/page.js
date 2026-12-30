import { createClient } from '@/lib/supabaseServer'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import ReviewsList from '@/app/dashboard/ReviewsList'
import { getBadge, getPriority } from '@/lib/plans'
import ReviewForm from '@/app/dashboard/ReviewForm'
import { enlaceWhatsApp } from '@/lib/contacto'
import TrackedLink from '@/app/components/TrackedLink'
import ContarVista from '@/app/components/ContarVista'
import OpenBadge from '@/app/components/OpenBadge'
import { estadoHorario, ahoraEnMalinalco } from '@/lib/hours'
import { CATEGORIA_POR_SLUG, slugDeCategoria } from '@/lib/categorias'
import { BrandTile } from '@/app/components/BrandIcon'
import { applyVisible } from '@/lib/visibility'
import PublicShell from '@/app/components/PublicShell'
import PhotoGallery from '@/app/components/PhotoGallery'
import { nombreBonito, textoBonito } from '@/lib/texto'
import { refDeOrigen } from '@/lib/insights'
import { leerFaq } from '@/lib/faq'
import PreguntasFicha from '@/app/components/PreguntasFicha'

// Siempre renderizar en el servidor con datos frescos (sin caché estática).
// Evita que fotos/horarios recién publicados aparezcan solo en unos dispositivos.
export const dynamic = 'force-dynamic'
export const revalidate = 0

const SITE_URL = 'https://enmalinalco.com'

// Título y descripción ÚNICOS por negocio: sin esto todas las fichas
// heredaban el mismo texto de la home y Google no las distinguía.
export async function generateMetadata({ params }) {
  const { slug } = await params
  const supabase = await createClient()
  const { data: b } = await applyVisible(
    supabase
      .from('businesses')
      .select('name, category, description, address')
      .eq('slug', slug)
  ).maybeSingle()

  if (!b) {
    return { title: 'Negocio no encontrado — En Malinalco' }
  }

  const catSlug = slugDeCategoria(b.category || '')
  const catName = CATEGORIA_POR_SLUG[catSlug]?.nombre || b.category || ''
  const title = `${b.name}${catName ? ` — ${catName}` : ''} en Malinalco`
  const description =
    (b.description && b.description.trim().slice(0, 155)) ||
    `${b.name}${catName ? `, ${catName.toLowerCase()}` : ''} en Malinalco, Pueblo Mágico.${b.address ? ` ${b.address}.` : ''} Encuéntralo en la guía En Malinalco.`
  const url = `${SITE_URL}/negocio/${slug}`

  return {
    title,
    description,
    alternates: { canonical: `/negocio/${slug}` },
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

// Convierte "13:00" → "1:00 p.m." para leer bonito.
function to12h(t) {
  if (!t) return ''
  const [H, M] = t.slice(0, 5).split(':').map(Number)
  const ap = H < 12 ? 'a.m.' : 'p.m.'
  let h = H % 12
  if (h === 0) h = 12
  return `${h}:${String(M).padStart(2, '0')} ${ap}`
}
// Agrega los UTM sin perder el #ancla. Solo https; cualquier otra cosa no se enlaza.
function conUtm(url, campaign) {
  if (!url?.startsWith('https://') || !URL.canParse(url)) return null
  const u = new URL(url)
  u.searchParams.set('utm_source', 'enmalinalco')
  u.searchParams.set('utm_medium', 'referral')
  u.searchParams.set('utm_campaign', campaign)
  return u.href
}
// JSON-LD con textos que escribe el dueño: sin escapar "<", un "</script>" rompería la página.
const jsonLd = (o) => ({ __html: JSON.stringify(o).replace(/</g, '\\u003c') })
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

// Ficha todavía no publicada, solo si quien la abre es su dueño.
async function fichaPropia(supabase, slug) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase
    .from('businesses').select('*').eq('slug', slug).eq('owner_id', user.id).maybeSingle()
  return data
}

export default async function NegocioPage({ params, searchParams }) {
  const { slug } = await params
  const sp = (await searchParams) || {}
  const supabase = await createClient()

  // Traer el negocio por slug (visible: activo o en periodo de gracia)
  const { data: visible } = await applyVisible(
    supabase.from('businesses').select('*').eq('slug', slug)
  ).maybeSingle()
  // Si aún no es pública, solo su dueño con sesión puede verla (vista previa).
  const business = visible || await fichaPropia(supabase, slug)

  if (!business) notFound()
  // Nunca mostrar títulos o descripciones GRITADOS.
  business.name = nombreBonito(business.name)
  business.description = textoBonito(business.description)

  // Origen (atribución): el `ref` llega en la URL desde historias/eventos
  // (p. ej. ?ref=historia:dia-de-muertos). Sin ?ref interno, deducimos la red o
  // el buscador (Referer o utm_source) para que Ojo de Jaguar sepa cuánto te trae
  // Facebook, Instagram o Google. La vista la cuenta <ContarVista> en el navegador.
  const hdrs = await headers()
  const ref = typeof sp.ref === 'string'
    ? sp.ref.slice(0, 80)
    : refDeOrigen(hdrs.get('referer'), typeof sp.utm_source === 'string' ? sp.utm_source : null)

  // Traer fotos y horarios
  const { data: photos } = await supabase
    .from('business_photos')
    .select('*')
    .eq('business_id', business.id)
    .order('sort_order')

  const { data: hours } = await supabase
    .from('business_hours')
    .select('*')
    .eq('business_id', business.id)

  // Migas de pan: Directorio / Categoría / Negocio (para no perder al cliente)
  const catSlug = slugDeCategoria(business.category || '')
  const catName = CATEGORIA_POR_SLUG[catSlug]?.nombre || business.category

  // Datos estructurados (Schema.org): esto es lo que leen Google (rich results)
  // y los buscadores de IA para entender y citar el negocio.
  const businessUrl = `${SITE_URL}/negocio/${slug}`
  const localBusiness = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    url: businessUrl,
    ...(business.description ? { description: business.description } : {}),
    ...(business.phone && business.phone !== '0' ? { telephone: business.phone } : {}),
    ...(business.address
      ? { address: { '@type': 'PostalAddress', streetAddress: business.address, addressLocality: 'Malinalco', addressRegion: 'Estado de México', addressCountry: 'MX' } }
      : { address: { '@type': 'PostalAddress', addressLocality: 'Malinalco', addressRegion: 'Estado de México', addressCountry: 'MX' } }),
    ...(business.lat && business.lng
      ? { geo: { '@type': 'GeoCoordinates', latitude: business.lat, longitude: business.lng } }
      : {}),
    ...((photos || []).length ? { image: photos.map((p) => p.url).filter(Boolean).slice(0, 6) } : {}),
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Directorio', item: `${SITE_URL}/` },
      ...(catName ? [{ '@type': 'ListItem', position: 2, name: catName, item: `${SITE_URL}/categoria/${catSlug}` }] : []),
      { '@type': 'ListItem', position: catName ? 3 : 2, name: business.name, item: businessUrl },
    ],
  }

  const esHospedaje = slugDeCategoria(business.category) === 'hospedaje'
  // Precio: campo precio_desde; si falta, se lee de la descripción ("Noche desde $1,500").
  const mPrecio = (business.description || '').match(/desde\s*\$\s?([\d.,]+)/i)
  const precioDesde = business.precio_desde
    ? `$${Number(business.precio_desde).toLocaleString('es-MX')}`
    : (mPrecio ? `$${mPrecio[1].replace(/[.,]$/, '')}` : null)

  // Dice qué lugar y de dónde viene: quien lo recibe puede atender varios.
  const mensajeWa = esHospedaje
    ? `¡Hola! Encontré 🏡 *${business.name}* en enmalinalco.com y me encantó 🌿 ¿Me ayudas con disponibilidad y precio para mis fechas?`
    : `Hola, vi *${business.name}* en enmalinalco.com y quiero información.`

  // Página propia donde se reserva (`reserva_url`). Los UTM dicen desde qué ficha salió.
  const reservaUrl = conUtm(business.reserva_url, `ficha_${business.slug}`)

  const faq = leerFaq(business.faq)
  const faqPage = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(({ p, r }) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })),
  }

  return (
    <PublicShell>
      {visible && <ContarVista bid={business.id} origen={ref} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(localBusiness)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbs)} />
      {faq.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqPage)} />}
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px 80px' }}>
      <style>{`
        .bc{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:28px;font-size:14px}
        .bc-link{display:inline-flex;align-items:center;gap:6px;color:#DCB24A;
          text-decoration:none;font-weight:600;transition:color .25s ease}
        .bc-link:hover{color:#EBC66A;text-decoration:underline;text-underline-offset:3px}
        .bc-sep{color:rgba(242,237,227,.3)}
        .bc-current{color:rgba(242,237,227,.55);min-width:0;overflow:hidden;
          text-overflow:ellipsis;white-space:nowrap;max-width:40vw}
        .reserva-accion{margin-left:auto;display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}
        .reserva-btn{width:100%;padding:11px 20px;border-radius:9999px;background:linear-gradient(180deg,#E7C86A,#DCB24A);
          color:#25201A;font-weight:700;text-decoration:none}
        .reserva-web{padding:8px 6px 4px;font-size:13px;color:rgba(240,232,212,.72);text-decoration:underline;
          text-decoration-color:rgba(220,178,74,.5);text-underline-offset:3px}
        .reserva-web:hover{color:#EBC66A}
        @media (max-width:560px){.reserva-accion{flex:1 1 100%;margin-left:0}.reserva-web{padding:12px 6px 8px}}
      `}</style>

      {!visible && (
        <p role="status" style={{ margin: '0 0 20px', padding: '12px 16px', borderRadius: 12, background: 'rgba(191,80,40,0.18)', border: '1px solid rgba(191,80,40,0.5)', color: '#F6F0E0', fontSize: 14, lineHeight: 1.5 }}>
          <strong>Vista previa.</strong> Esta ficha todavía no es pública: solo tú la ves con tu sesión.
        </p>
      )}

      <nav className="bc" aria-label="Ruta de navegación">
        <Link href="/#categorias" className="bc-link">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
          Directorio
        </Link>
        {business.category && (
          <>
            <span className="bc-sep" aria-hidden="true">/</span>
            <Link href={`/categoria/${catSlug}`} className="bc-link">{catName}</Link>
          </>
        )}
        <span className="bc-sep" aria-hidden="true">/</span>
        <span className="bc-current">{business.name}</span>
      </nav>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 style={{
          margin: 0,
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: 'clamp(32px, 7vw, 46px)', fontWeight: 500, color: '#F6F0E0', lineHeight: 1.06,
        }}>
          {business.name}
        </h1>
        {getBadge(business.plan) && (
          <span style={{ padding: '5px 13px', background: 'linear-gradient(180deg,#E7C86A,#DCB24A)', color: '#25201A', borderRadius: 9999, fontSize: 12, fontWeight: 700, letterSpacing: '0.03em' }}>
            {getBadge(business.plan)}
          </span>
        )}
      </div>
      <p style={{ color: '#DCB24A', margin: '6px 0 0', fontSize: 13, fontWeight: 600, letterSpacing: '0.04em' }}>{business.giro ? `${business.giro} · ${business.category}` : business.category}</p>

      <PhotoGallery photos={photos || []} />

      {business.description && (
        <p style={{ marginTop: 24, whiteSpace: 'pre-line' }}>{business.description}</p>
      )}

      {(precioDesde || business.whatsapp || reservaUrl) && (
        <div className="reserva" style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', padding: '14px 18px', borderRadius: 14, background: 'rgba(220,178,74,0.10)', border: '1px solid rgba(220,178,74,0.35)' }}>
          {precioDesde && (
            <div>
              <div style={{ fontSize: 12, color: 'rgba(240,232,212,0.65)', letterSpacing: '.04em' }}>{esHospedaje ? 'Noche desde' : 'Desde'}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#EBC66A' }}>{precioDesde} <span style={{ fontSize: 12, fontWeight: 500, opacity: .7 }}>MXN</span></div>
            </div>
          )}
          {(business.whatsapp || reservaUrl) && (
            <div className="reserva-accion">
              {business.whatsapp ? (
                <TrackedLink bid={business.id} kind="whatsapp" href={enlaceWhatsApp(business.whatsapp, mensajeWa)} target="_blank" rel="noopener noreferrer" className="reserva-btn">
                  {esHospedaje ? 'Reservar por WhatsApp →' : 'Escribir por WhatsApp →'}
                </TrackedLink>
              ) : (
                <TrackedLink event="reserva_directa_click" eventParams={{ origen: `ficha_${business.slug}` }} href={reservaUrl} target="_blank" rel="noopener" className="reserva-btn">
                  Reservar directo →
                </TrackedLink>
              )}
              {business.whatsapp && reservaUrl && (
                <TrackedLink event="reserva_directa_click" eventParams={{ origen: `ficha_${business.slug}` }} href={reservaUrl} target="_blank" rel="noopener" className="reserva-web">
                  Conoce más en {new URL(reservaUrl).hostname.replace(/^www\./, '')}
                </TrackedLink>
              )}
            </div>
          )}
        </div>
      )}

      <PreguntasFicha
        items={faq}
        nombre={business.name}
        nota={esHospedaje ? 'Resuelve tus dudas antes de reservar' : 'Resuelve tus dudas antes de venir'}
        bid={business.id}
        whatsapp={business.whatsapp && enlaceWhatsApp(business.whatsapp, `Hola, leí las preguntas frecuentes de *${business.name}* en enmalinalco.com y me quedó una duda: `)}
      />

      {(() => {
        // WhatsApp y Ubicación: en todos los planes.
        // Redes sociales (IG/FB): solo Tier 2 y 3 (Cuāuhtli en adelante).
        const social = getPriority(business.plan) >= 2
        const mapsHref = business.maps_url
          ? business.maps_url
          : (business.lat && business.lng
              ? `https://www.google.com/maps/search/?api=1&query=${business.lat},${business.lng}`
              : null)
        const chips = []
        if (business.whatsapp) {
          chips.push({ brand: 'whatsapp', label: 'WhatsApp', href: enlaceWhatsApp(business.whatsapp, mensajeWa) })
        }
        if (business.instagram && social) {
          const ig = business.instagram.startsWith('http')
            ? business.instagram
            : `https://instagram.com/${business.instagram.replace(/^@/, '')}`
          chips.push({ brand: 'instagram', label: 'Instagram', href: ig })
        }
        if (business.facebook && social) {
          chips.push({ brand: 'facebook', label: 'Facebook', href: business.facebook })
        }
        if (mapsHref) {
          chips.push({ brand: 'maps', label: 'Cómo llegar', href: mapsHref })
        }

        return (
          <div style={{ marginTop: 28 }}>
            {business.address && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <BrandTile brand="address" size={40} />
                <span style={{ fontSize: 15, color: 'rgba(240,232,212,0.9)', lineHeight: 1.4 }}>{business.address}</span>
              </div>
            )}
            {business.phone && business.phone !== '0' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <BrandTile brand="phone" size={40} />
                <TrackedLink bid={business.id} kind="phone" href={`tel:${business.phone}`} style={{ fontSize: 15, color: 'rgba(240,232,212,0.9)', textDecoration: 'none' }}>{business.phone}</TrackedLink>
              </div>
            )}
            {(business.lat && business.lng) || business.address ? (
              <div style={{ margin: '4px 0 18px', borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(240,232,212,0.14)', aspectRatio: '16 / 9', maxHeight: 340, background: 'rgba(240,232,212,0.05)' }}>
                <iframe
                  title={`Mapa de ${business.name}`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(business.lat && business.lng ? `${business.lat},${business.lng}` : `${business.address}, Malinalco, Estado de México`)}&z=16&output=embed`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  style={{ border: 0, width: '100%', height: '100%', display: 'block' }}
                />
              </div>
            ) : null}
            {chips.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                {chips.map((c) => {
                  const chipStyle = {
                    display: 'inline-flex', alignItems: 'center', gap: 9,
                    padding: '8px 16px 8px 8px',
                    background: 'rgba(240,232,212,0.06)',
                    border: '1px solid rgba(240,232,212,0.14)',
                    borderRadius: 9999,
                    textDecoration: 'none',
                    color: '#F0E8D4', fontSize: 14, fontWeight: 600,
                  }
                  // WhatsApp, mapa y redes (IG/FB) cuentan como interacción.
                  const trackKind = ['whatsapp', 'maps', 'instagram', 'facebook'].includes(c.brand) ? c.brand : null
                  const common = { href: c.href, target: '_blank', rel: 'noopener noreferrer', style: chipStyle }
                  const inner = (<><BrandTile brand={c.brand} size={30} />{c.label}</>)
                  return trackKind
                    ? <TrackedLink key={c.brand} bid={business.id} kind={trackKind} {...common}>{inner}</TrackedLink>
                    : <a key={c.brand} {...common}>{inner}</a>
                })}
              </div>
            )}
          </div>
        )
      })()}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 36, marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>{esHospedaje ? 'Horario de recepción' : 'Horarios'}</h2>
        <OpenBadge estado={estadoHorario(hours)} />
      </div>
      {(hours || []).length === 0 ? (
        <p style={{ color: 'rgba(240,232,212,0.55)' }}>Sin horarios publicados.</p>
      ) : (
        <div style={{
          background: 'rgba(240,232,212,0.05)',
          border: '1px solid rgba(240,232,212,0.12)',
          borderRadius: 14,
          overflow: 'hidden',
          maxWidth: 420,
        }}>
          {(() => { const hoyDow = ahoraEnMalinalco().dow; return [...hours].sort((a, b) => a.day_of_week - b.day_of_week).map((h, i) => {
            const isToday = hoyDow === h.day_of_week
            return (
              <div key={h.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '11px 16px',
                borderTop: i === 0 ? 'none' : '1px solid rgba(240,232,212,0.08)',
                background: isToday ? 'rgba(220,178,74,0.10)' : 'transparent',
              }}>
                <span style={{ fontSize: 14, fontWeight: isToday ? 700 : 500, color: isToday ? '#DCB24A' : 'rgba(240,232,212,0.85)' }}>
                  {DIAS[h.day_of_week]}{isToday ? ' · hoy' : ''}
                </span>
                {h.is_closed ? (
                  <span style={{ fontSize: 13, fontStyle: 'italic', color: 'rgba(240,232,212,0.4)' }}>Cerrado</span>
                ) : (
                  <span style={{ fontSize: 14, fontWeight: 500, color: isToday ? '#EBC66A' : 'rgba(240,232,212,0.85)', textAlign: 'right' }}>
                    {h.break_start && h.break_end
                      ? `${to12h(h.open_time)} – ${to12h(h.break_start)} y ${to12h(h.break_end)} – ${to12h(h.close_time)}`
                      : `${to12h(h.open_time)} – ${to12h(h.close_time)}`}
                  </span>
                )}
              </div>
            )
          }) })()}
        </div>
      )}
      {esHospedaje && (hours || []).length > 0 && (
        <p style={{ color: 'rgba(240,232,212,0.6)', fontSize: 13, marginTop: 10, maxWidth: 420 }}>
          Es el horario de atención y recepción. Confirma tu hora de llegada al reservar.
        </p>
      )}
      <hr style={{ margin: '32px 0' }} />
      <ReviewsList businessId={business.id} publico />
      <div style={{ marginTop: 32 }}>
        <ReviewForm businessId={business.id} />
      </div>
    </div>
    </PublicShell>
  )
}
