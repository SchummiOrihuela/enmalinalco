import { notFound } from 'next/navigation'
import Link from 'next/link'
import PublicShell from '@/app/components/PublicShell'
import BackToTop from '@/app/components/BackToTop'
import TrackedLink from '@/app/components/TrackedLink'
import DestacadosCategoria from './DestacadosCategoria'
import { getArticulo, getTodosLosSlugs, ARTICULO_POR_SLUG } from '@/lib/articulos'
import { CATEGORIA_POR_SLUG } from '@/lib/categorias'
import { hoyEnMalinalco } from '@/lib/eventosLanding'
import { eventoVigente } from '@/lib/fiestas'
import { ORG_ID, AUTOR_ID, autorLd } from '@/lib/entidad'

const SITE_URL = 'https://enmalinalco.com'

// Contenido estático: pre-generamos una página por artículo en el build.
export const dynamic = 'force-static'
// Se rehace una vez al día para que "Sigue leyendo" no recomiende fiestas que ya pasaron.
export const revalidate = 86400

export function generateStaticParams() {
  return getTodosLosSlugs().map((slug) => ({ slug }))
}

// Título y descripción ÚNICOS por artículo (clave para que Google y la IA
// distingan cada historia y la citen con su propio contexto).
export async function generateMetadata({ params }) {
  const { slug } = await params
  const a = getArticulo(slug)
  if (!a) return { title: 'Historia no encontrada — En Malinalco' }

  // seoTitle/seoDescription: texto optimizado para la SERP (corto, con gancho
  // y palabra clave al frente) SIN cambiar el H1 visible del artículo. Si no se
  // define, se usa el patrón por defecto. Clave para subir el CTR en móvil,
  // donde Google trunca el título a ~60 caracteres.
  const title = a.seoTitle || `${a.titulo} — En Malinalco`
  const description = a.seoDescription || a.excerpt
  const url = `${SITE_URL}/historias/${slug}`

  return {
    title,
    description,
    alternates: { canonical: `/historias/${slug}` },
    openGraph: {
      type: 'article',
      url,
      siteName: 'enmalinalco.com',
      locale: 'es_MX',
      title: a.titulo,
      description,
      publishedTime: a.fechaISO,
      authors: [a.autor],
      images: a.imagen ? [{ url: `${SITE_URL}${a.imagen}` }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: a.titulo,
      description,
      images: a.imagen ? [`${SITE_URL}${a.imagen}`] : undefined,
    },
  }
}

// Atribución automática: a todo enlace a una ficha (/negocio/<slug>) dentro del
// artículo le añade ?ref=historia:<slug-del-artículo>. Así, cuando el lector
// abre esa ficha, track_view registra de qué historia vino (ver supabase/
// sql/events.sql y el panel "Mi inteligencia"). No duplica el ref si ya existe.
function conRef(html, articleSlug) {
  if (!html || !articleSlug) return html
  const ref = `historia:${articleSlug}`
  return html.replace(/href="(\/negocio\/[a-z0-9-]+)"(?![^>]*\?ref=)/gi, `href="$1?ref=${ref}"`)
}

// ── Renderer de bloques ──────────────────────────────────────────────
// El cuerpo del artículo es un array de bloques tipados (ver lib/articulos.js).
// `slug` es el slug del artículo, para la atribución automática de los enlaces.
function Bloque({ b, slug }) {
  switch (b.t) {
    case 'p':
      return <p className="art-p" dangerouslySetInnerHTML={{ __html: conRef(b.html, slug) }} />
    case 'h2':
      return <h2 id={b.id} className="art-h2">{b.text}</h2>
    case 'h3':
      return <h3 className="art-h3">{b.text}</h3>
    case 'ul':
      return (
        <ul className="art-ul">
          {b.items.map((it, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: conRef(it, slug) }} />
          ))}
        </ul>
      )
    case 'callout':
      return (
        <aside className="art-callout">
          {b.titulo && <div className="art-callout-h">{b.titulo}</div>}
          <ul className="art-ul">
            {b.items.map((it, i) => (
              <li key={i} dangerouslySetInnerHTML={{ __html: conRef(it, slug) }} />
            ))}
          </ul>
        </aside>
      )
    case 'tabla':
      return (
        <div className="art-tabla-w">
          <table className="art-tabla">
            <thead>
              <tr>{b.cab.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {b.filas.map((f, i) => (
                <tr key={i}>
                  {f.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
          {b.nota && <p className="art-tabla-nota" dangerouslySetInnerHTML={{ __html: b.nota }} />}
        </div>
      )
    case 'rest': {
      // Si la tarjeta trae `slug` del negocio, su nombre enlaza a la ficha con
      // atribución a esta historia (y se muestra "Ver ficha →").
      const fichaHref = b.slug ? `/negocio/${b.slug}?ref=historia:${slug}` : null
      return (
        <div className="art-rest">
          <span className="art-rest-n">{b.n}</span>
          <div className="art-rest-body">
            <h3 className="art-rest-name">
              {fichaHref ? <Link href={fichaHref}>{b.nombre}</Link> : b.nombre}
              {b.tipo && <span className="art-rest-type"> — {b.tipo}</span>}
            </h3>
            <p className="art-rest-txt" dangerouslySetInnerHTML={{ __html: conRef(b.html, slug) }} />
            {b.precio && <span className="art-rest-price">{b.precio}</span>}
            {fichaHref && (
              <Link href={fichaHref} className="art-rest-ficha">Ver ficha en el directorio →</Link>
            )}
          </div>
        </div>
      )
    }
    case 'destacados':
      return <DestacadosCategoria categorias={b.categorias} articleSlug={slug} titulo={b.titulo} texto={b.texto} />
    case 'ctaNegocio':
      return (
        <aside className="art-cta-neg">
          {b.titulo && <h3 className="art-cta-neg-h">{b.titulo}</h3>}
          {b.html && <p className="art-cta-neg-p" dangerouslySetInnerHTML={{ __html: b.html }} />}
          <Link href="/#negocios" className="art-cta-neg-btn">
            Registra tu negocio
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </Link>
        </aside>
      )
    case 'ctaReserva': {
      // CTA de reserva directa para el VIAJERO → canteraycalma.com. El clic se
      // registra en GA4 como 'reserva_directa_click' (ver TrackedLink), con
      // `origen` para saber desde qué historia salió. El mismo valor va en
      // utm_campaign para atribuir la visita en el GA4 de canteraycalma.com.
      const origen = b.origen || 'historia'
      const href = `https://canteraycalma.com/?utm_source=enmalinalco&utm_medium=referral&utm_campaign=${origen}`
      return (
        <aside className="art-cta-res">
          <p className="art-cta-res-eyebrow">Reserva directa</p>
          <h3 className="art-cta-res-h">{b.titulo || '¿Ya tienes dónde quedarte en Malinalco?'}</h3>
          <p
            className="art-cta-res-p"
            dangerouslySetInnerHTML={{
              __html:
                b.html ||
                'Reserva directo con el anfitrión en <strong>Cantera y Calma</strong>: departamentos, casa completa y habitación para dos, atención personal y el mejor precio —sin comisiones de intermediarios.',
            }}
          />
          <TrackedLink
            className="art-cta-res-btn"
            href={href}
            target="_blank"
            rel="noopener"
            event="reserva_directa_click"
            eventParams={{ origen }}
          >
            Ver casas y reservar
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </TrackedLink>
        </aside>
      )
    }
    default:
      return null
  }
}

export default async function HistoriaPage({ params }) {
  const { slug } = await params
  const a = getArticulo(slug)
  if (!a) notFound()

  const catDir = a.categoriaDirSlug ? CATEGORIA_POR_SLUG[a.categoriaDirSlug] : null
  const url = `${SITE_URL}/historias/${slug}`

  // Artículos relacionados (enlaces internos "Sigue leyendo"): refuerzan el SEO
  // y mantienen al visitante dentro del sitio.
  const relacionados = (a.relacionados || [])
    .map((s) => ARTICULO_POR_SLUG[s])
    .filter((r) => r && eventoVigente(r.evento, hoyEnMalinalco()))

  // ── Datos estructurados (Schema.org) ──────────────────────────────
  // Article: para rich results y para que la IA entienda y cite la historia.
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.titulo,
    description: a.excerpt,
    ...(a.imagen ? { image: [`${SITE_URL}${a.imagen}`] } : {}),
    datePublished: a.fechaISO,
    dateModified: a.fechaActualizadoISO || a.fechaISO,
    // GEO: autor = persona real con experiencia local (E-E-A-T), ligada a la
    // organización del grafo global (layout).
    author: { ...autorLd, '@id': AUTOR_ID },
    publisher: { '@id': ORG_ID, '@type': 'Organization', name: 'En Malinalco', url: SITE_URL },
    about: { '@type': 'Place', name: 'Malinalco, Estado de México' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    articleSection: a.categoria,
    inLanguage: 'es-MX',
  }
  // BreadcrumbList: Directorio / Categoría / Historia.
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Historias del pueblo', item: `${SITE_URL}/historias` },
      ...(catDir ? [{ '@type': 'ListItem', position: 2, name: catDir.nombre, item: `${SITE_URL}/categoria/${catDir.slug}` }] : []),
      { '@type': 'ListItem', position: catDir ? 3 : 2, name: a.titulo, item: url },
    ],
  }
  // FAQPage: cada pregunta es citable por Google y por asistentes de IA.
  const faqLd = (a.faq && a.faq.length)
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: a.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }
    : null

  return (
    <PublicShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />}

      <style>{`
        .art-wrap{max-width:720px;margin:0 auto;padding:28px 24px 96px}
        .bc{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:28px;font-size:14px}
        .bc-link{display:inline-flex;align-items:center;gap:6px;color:#DCB24A;text-decoration:none;font-weight:600;transition:color .25s ease}
        .bc-link:hover{color:#EBC66A;text-decoration:underline;text-underline-offset:3px}
        .bc-sep{color:rgba(242,237,227,.3)}
        .bc-current{color:rgba(242,237,227,.55);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:46vw}

        .art-eyebrow{color:#DCB24A;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 10px}
        .art-title{margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(32px,6vw,48px);font-weight:500;color:#F6F0E0;line-height:1.06}
        .art-sub{margin:16px 0 0;font-size:18px;line-height:1.55;color:rgba(242,237,227,.78)}
        .art-meta{display:flex;flex-wrap:wrap;gap:8px 14px;margin:20px 0 0;font-size:13px;color:rgba(242,237,227,.5)}
        .art-tldr{margin:22px 0 0;padding:14px 18px;border-left:3px solid #C9A24B;background:rgba(201,162,75,.08);border-radius:8px}
        .art-tldr-h{margin:0 0 4px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#C9A24B;font-weight:700}
        .art-tldr-p{margin:0;font-size:16px;line-height:1.55;color:rgba(242,237,227,.9)}
        .art-meta span{display:inline-flex;align-items:center;gap:6px}

        .art-figure{margin:28px 0 8px}
        .art-hero{border-radius:18px;overflow:hidden;aspect-ratio:16/9;background:#1C3B28}
        .art-hero img{width:100%;height:100%;object-fit:cover;display:block}
        .art-hero-credito{margin:6px 2px 0;font-size:12px;line-height:1.4;color:#6B7A6E;text-align:right}
        .art-hero-credito a{color:inherit;text-decoration:underline}

        .art-body{margin-top:28px}
        .art-p{font-size:17px;line-height:1.72;color:rgba(242,237,227,.9);margin:0 0 20px}
        .art-p a,.art-ul a{color:#EBC66A;text-decoration:underline;text-underline-offset:3px;font-weight:600}
        .art-p a:hover,.art-ul a:hover{color:#F4D98A}
        .art-h2{font-family:'Cormorant Garamond',Georgia,serif;font-size:30px;font-weight:500;color:#F6F0E0;margin:44px 0 16px;scroll-margin-top:80px}
        .art-h3{font-size:19px;font-weight:700;color:#F6F0E0;margin:28px 0 10px}
        .art-ul{margin:0 0 22px;padding-left:4px;list-style:none}
        .art-ul li{position:relative;padding-left:26px;margin-bottom:11px;font-size:16px;line-height:1.6;color:rgba(242,237,227,.88)}
        .art-ul li::before{content:'';position:absolute;left:6px;top:11px;width:7px;height:7px;border-radius:50%;background:#DCB24A}

        /* Tabla de datos (tarifas, clima): cabe en celular sin scroll lateral */
        .art-tabla-w{margin:0 0 26px}
        .art-tabla{width:100%;border-collapse:collapse;font-size:15px;line-height:1.4;color:rgba(242,237,227,.88)}
        .art-tabla th,.art-tabla td{padding:10px 8px;text-align:left;border-bottom:1px solid rgba(220,178,74,.18);vertical-align:top}
        .art-tabla thead th{color:#EBC66A;font-size:13px;font-weight:700;border-bottom-color:rgba(220,178,74,.45)}
        .art-tabla tbody th{font-weight:600;color:#F6F0E0}
        .art-tabla-nota{margin:10px 0 0;font-size:13px;line-height:1.5;color:rgba(242,237,227,.62)}
        .art-tabla-nota a{color:#EBC66A;text-decoration:underline;text-underline-offset:3px}

        /* Tarjeta de restaurante numerada (crema sobre verde: estilo de la marca) */
        .art-rest{display:flex;gap:16px;background:#F5ECD7;border-radius:16px;padding:20px 22px;margin:0 0 14px;box-shadow:0 10px 30px rgba(0,0,0,.14)}
        .art-rest-n{flex:0 0 auto;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;font-weight:800;font-size:16px}
        .art-rest-body{min-width:0}
        .art-rest-name{margin:3px 0 0;font-size:19px;font-weight:700;color:#2A2016;line-height:1.25}
        .art-rest-name a{color:inherit;text-decoration:none}
        .art-rest-name a:hover{text-decoration:underline;text-decoration-color:#8A6D2F}
        .art-rest-type{font-weight:600;color:#8A6D2F}
        .art-rest-txt{margin:8px 0 0;font-size:15px;line-height:1.6;color:#4A4034}
        .art-rest-price{display:inline-block;margin-top:10px;font-size:12px;font-weight:700;color:#8A6D2F;background:rgba(138,109,47,.1);padding:4px 10px;border-radius:9999px}
        .art-rest-ficha{display:inline-block;margin:10px 0 0 10px;font-size:12px;font-weight:700;color:#1C3B28;text-decoration:none}
        .art-rest-ficha:hover{text-decoration:underline}

        /* Callout de tips */
        .art-callout{background:rgba(220,178,74,.08);border:1px solid rgba(220,178,74,.28);border-radius:16px;padding:22px 24px;margin:26px 0}
        .art-callout-h{font-weight:700;color:#EBC66A;font-size:14px;letter-spacing:.04em;text-transform:uppercase;margin-bottom:12px}
        .art-callout .art-ul{margin-bottom:0}

        /* CTA para dueños de negocio: muestra el beneficio de aparecer */
        .art-cta-neg{background:linear-gradient(135deg,#1C3B28,#24402B);border:1px solid rgba(220,178,74,.3);border-radius:18px;padding:28px;margin:34px 0;text-align:center}
        .art-cta-neg-h{font-family:'Cormorant Garamond',Georgia,serif;font-size:26px;font-weight:500;color:#F6F0E0;margin:0 0 10px}
        .art-cta-neg-p{font-size:15.5px;line-height:1.6;color:rgba(242,237,227,.82);margin:0 auto 20px;max-width:52ch}
        .art-cta-neg-btn{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;font-weight:700;font-size:15px;padding:12px 24px;border-radius:9999px;text-decoration:none;transition:transform .2s ease,box-shadow .2s ease}
        .art-cta-neg-btn:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(220,178,74,.3)}

        /* CTA de RESERVA DIRECTA (viajero → canteraycalma.com). Tono cálido y
           de alta intención, distinto del CTA verde para dueños de negocio. */
        .art-cta-res{background:linear-gradient(135deg,rgba(28,46,59,.6),rgba(220,178,74,.14));border:1px solid rgba(220,178,74,.38);border-radius:18px;padding:28px;margin:34px 0;text-align:center}
        .art-cta-res-eyebrow{color:#EBC66A;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 8px}
        .art-cta-res-h{font-family:'Cormorant Garamond',Georgia,serif;font-size:26px;font-weight:500;color:#F6F0E0;margin:0 0 10px}
        .art-cta-res-p{font-size:15.5px;line-height:1.6;color:rgba(242,237,227,.84);margin:0 auto 20px;max-width:54ch}
        .art-cta-res-p strong{color:#F4D98A}
        .art-cta-res-btn{display:inline-flex;align-items:center;gap:8px;background:#DCB24A;color:#1C2E3B;font-weight:800;font-size:15px;padding:12px 26px;border-radius:9999px;text-decoration:none;transition:transform .2s ease,box-shadow .2s ease}
        .art-cta-res-btn:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(220,178,74,.35)}

        /* FAQ */
        .art-faq{margin-top:48px}
        .art-faq-h{font-family:'Cormorant Garamond',Georgia,serif;font-size:30px;font-weight:500;color:#F6F0E0;margin:0 0 18px}
        .art-faq details{background:rgba(240,232,212,.05);border:1px solid rgba(240,232,212,.12);border-radius:14px;padding:4px 20px;margin-bottom:10px}
        .art-faq summary{cursor:pointer;list-style:none;padding:16px 0;font-weight:700;font-size:16px;color:#F6F0E0;display:flex;align-items:center;justify-content:space-between;gap:12px}
        .art-faq summary::-webkit-details-marker{display:none}
        .art-faq summary::after{content:'+';font-size:22px;color:#DCB24A;font-weight:400;line-height:1}
        .art-faq details[open] summary::after{content:'–'}
        .art-faq-a{padding:0 0 18px;font-size:15.5px;line-height:1.65;color:rgba(242,237,227,.82)}

        /* Sigue leyendo (enlaces internos) */
        .art-rel{margin-top:52px}
        .art-rel-h{font-family:'Cormorant Garamond',Georgia,serif;font-size:28px;font-weight:500;color:#F6F0E0;margin:0 0 18px}
        .art-rel-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px}
        .art-rel-card{background:#F5ECD7;border-radius:14px;overflow:hidden;text-decoration:none;display:flex;flex-direction:column;box-shadow:0 8px 22px rgba(0,0,0,.12);transition:transform .22s ease,box-shadow .22s ease}
        .art-rel-card:hover{transform:translateY(-4px);box-shadow:0 14px 34px rgba(0,0,0,.2)}
        .art-rel-img{aspect-ratio:16/9;overflow:hidden;background:#1C3B28}
        .art-rel-img img{width:100%;height:100%;object-fit:cover}
        .art-rel-body{padding:14px 16px}
        .art-rel-tag{color:#8A6D2F;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}
        .art-rel-title{font-family:'Cormorant Garamond',Georgia,serif;font-size:18px;font-weight:600;color:#2A2016;line-height:1.2;margin:6px 0 0}

        /* Cierre: directorio sólido para el turista */
        .art-dir{margin-top:44px;padding-top:30px;border-top:1px solid rgba(240,232,212,.14);text-align:center}
        .art-dir-p{font-size:16px;color:rgba(242,237,227,.8);margin:0 0 16px}
        .art-dir-btn{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(220,178,74,.4);color:#EBC66A;font-weight:600;font-size:15px;padding:11px 22px;border-radius:9999px;text-decoration:none;transition:background .2s ease}
        .art-dir-btn:hover{background:rgba(220,178,74,.1)}
      `}</style>

      <article className="art-wrap">
        <nav className="bc" aria-label="Ruta de navegación">
          <Link href="/historias" className="bc-link">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
            Historias
          </Link>
          {catDir && (
            <>
              <span className="bc-sep" aria-hidden="true">/</span>
              <Link href={`/categoria/${catDir.slug}`} className="bc-link">{catDir.nombre}</Link>
            </>
          )}
          <span className="bc-sep" aria-hidden="true">/</span>
          <span className="bc-current">{a.titulo}</span>
        </nav>

        <header>
          <p className="art-eyebrow">{a.categoria}</p>
          <h1 className="art-title">{a.titulo}</h1>
          {a.subtitulo && <p className="art-sub">{a.subtitulo}</p>}
          <div className="art-meta">
            <span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
              <time dateTime={a.fechaISO}>{a.fechaDisplay}</time>
            </span>
            {a.fechaActualizadoISO && a.fechaActualizadoISO !== a.fechaISO && (
              <span>
                Actualizado <time dateTime={a.fechaActualizadoISO}>{a.fechaActualizadoDisplay || a.fechaActualizadoISO}</time>
              </span>
            )}
            <span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
              {a.lectura} de lectura
            </span>
            {a.autor && (
              <span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                {a.autor}
              </span>
            )}
          </div>
        </header>

        {/* GEO: respuesta directa al inicio ("En corto"). Es el párrafo que
            una IA puede citar tal cual; usa `resumen` o, si no hay, el excerpt. */}
        <aside className="art-tldr" aria-label="En corto">
          <p className="art-tldr-h">En corto</p>
          <p className="art-tldr-p">{a.resumen || a.excerpt}</p>
        </aside>

        {a.imagen && (
          <figure className="art-figure">
            <div className="art-hero">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.imagen} alt={a.imagenAlt || a.titulo} width="1280" height="720" />
            </div>
            {a.imagenCredito && (
              <figcaption
                className="art-hero-credito"
                dangerouslySetInnerHTML={{ __html: a.imagenCredito }}
              />
            )}
          </figure>
        )}

        <div className="art-body">
          {a.cuerpo.map((b, i) => <Bloque key={i} b={b} slug={slug} />)}
        </div>

        {a.faq && a.faq.length > 0 && (
          <section className="art-faq" aria-label="Preguntas frecuentes">
            <h2 className="art-faq-h">Preguntas frecuentes</h2>
            {a.faq.map((f, i) => (
              <details key={i}>
                <summary>{f.q}</summary>
                <div className="art-faq-a" dangerouslySetInnerHTML={{ __html: conRef(f.a, slug) }} />
              </details>
            ))}
          </section>
        )}

        {relacionados.length > 0 && (
          <section className="art-rel" aria-label="Sigue leyendo">
            <h2 className="art-rel-h">Sigue leyendo</h2>
            <div className="art-rel-grid">
              {relacionados.map((r) => (
                <Link key={r.slug} href={`/historias/${r.slug}`} className="art-rel-card">
                  {r.imagen && (
                    <div className="art-rel-img">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.imagen} alt={r.imagenAlt || r.titulo} width="400" height="225" loading="lazy" />
                    </div>
                  )}
                  <div className="art-rel-body">
                    <span className="art-rel-tag">{r.categoria}</span>
                    <h3 className="art-rel-title">{r.titulo}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="art-dir">
          <p className="art-dir-p">Descubre todo lo que vale la pena en Malinalco, en un solo lugar.</p>
          <Link href="/#categorias" className="art-dir-btn">
            Explorar el directorio
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </Link>
        </div>
      </article>
      <BackToTop />
    </PublicShell>
  )
}
