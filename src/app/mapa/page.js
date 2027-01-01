import { createClient } from '@/lib/supabaseServer'
import Link from 'next/link'
import PublicShell from '@/app/components/PublicShell'
import { slugDeCategoria, normaliza, CATEGORIA_POR_SLUG } from '@/lib/categorias'
import { getPriority, getBadge } from '@/lib/plans'
import { LUGARES } from '@/lib/lugares'
import { applyVisible } from '@/lib/visibility'
import { estadoHorario } from '@/lib/hours'
import { enZonaMalinalco } from '@/lib/geo'
import { nombreBonito, textoBonito, precioFicha } from '@/lib/texto'
import Icono from './Icono'
import Brujula from './Brujula'

const SITE_URL = 'https://enmalinalco.com'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata = {
  title: 'Mapa de Malinalco — Negocios y lugares, abiertos ahora',
  description:
    'Mapa de Malinalco: zona arqueológica, ex convento agustino, jardín, mercado, capillas de los barrios y petrograbados, más los negocios verificados abiertos ahora.',
  alternates: { canonical: '/mapa' },
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/mapa`,
    siteName: 'enmalinalco.com',
    locale: 'es_MX',
    title: 'Mapa de Malinalco — Negocios y lugares',
    description: 'Zona arqueológica, convento, barrios y negocios verificados en un solo mapa del pueblo.',
  },
}

export default async function MapaPage() {
  const supabase = await createClient()

  const { data: all } = await applyVisible(
    supabase.from('businesses').select('*')
  )
  // Solo los que tienen coordenadas en la zona: un punto lejano alejaría todo el mapa.
  const businesses = (all || [])
    .filter((b) => enZonaMalinalco(b.lat, b.lng))
    .sort((a, b) => getPriority(b.plan) - getPriority(a.plan))

  const ids = businesses.map((b) => b.id)

  const firstPhoto = {}
  if (ids.length) {
    const { data: photos } = await supabase
      .from('business_photos')
      .select('business_id,url,sort_order,is_primary')
      .in('business_id', ids)
      .order('is_primary', { ascending: false })
      .order('sort_order')
    for (const p of photos || []) {
      if (firstPhoto[p.business_id] === undefined) firstPhoto[p.business_id] = p.url
    }
  }

  const hoursByBiz = {}
  if (ids.length) {
    const { data: hrs } = await supabase
      .from('business_hours')
      .select('business_id,day_of_week,open_time,close_time,break_start,break_end,is_closed')
      .in('business_id', ids)
    for (const h of hrs || []) (hoursByBiz[h.business_id] ||= []).push(h)
  }

  const negocios = businesses.map((b) => {
    const e = estadoHorario(hoursByBiz[b.id] || [])
    const categorySlug = slugDeCategoria(b.category || '')
    const nombre = nombreBonito(b.name)
    const desc = textoBonito(b.description || '')
    // En hospedaje el horario es el de recepción: "cerrado" no quiere decir que no haya lugar.
    const recepcion = categorySlug === 'hospedaje' && e.label
    return {
      negocio: true,
      id: b.id,
      slug: b.slug,
      nombre,
      corto: nombre,
      insignia: getBadge(b.plan) || null,
      tipo: b.giro || b.category || 'Negocio',
      categorySlug,
      lat: Number(b.lat),
      lng: Number(b.lng),
      precio: precioFicha(b.precio_desde, b.description),
      photo: firstPhoto[b.id] || null,
      desc: desc.length > 260 ? `${desc.slice(0, 260).replace(/\s+\S*$/, '')}…` : desc,
      texto: normaliza([nombre, b.giro, b.category, b.address, b.description, ...(CATEGORIA_POR_SLUG[categorySlug]?.sinonimos || [])].join(' ')),
      estado: {
        recepcion: !!recepcion,
        open: !!e.open,
        opensSoon: !!e.opensSoon,
        label: recepcion ? `Recepción: ${e.label === 'Abierto ahora' ? 'abierta ahora' : e.label.toLowerCase()}` : e.label || '',
      },
    }
  })
  const lugares = LUGARES.map((l) => ({
    id: l.id, nombre: l.nombre, corto: l.corto, tipo: l.tipo, breve: l.breve, desc: l.desc, grupo: l.grupo,
    lat: l.lat, lng: l.lng, historia: l.historia, foto: !!l.foto,
    texto: normaliza([l.nombre, l.corto, l.tipo, l.desc, l.palabras].join(' ')),
  }))
  // Intercalados: los negocios (por plan) se ven junto a los lugares que la gente ya viene a buscar.
  const puntos = []
  for (let i = 0; i < Math.max(lugares.length, negocios.length); i++) {
    if (lugares[i]) puntos.push(lugares[i])
    if (negocios[i]) puntos.push(negocios[i])
  }

  // Datos estructurados: los lugares del pueblo como atracciones con coordenadas.
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Lugares del pueblo en el mapa de Malinalco',
    itemListElement: LUGARES.map((l, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'TouristAttraction',
        name: l.nombre,
        description: l.desc,
        geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng },
        ...(l.historia ? { url: `${SITE_URL}/historias/${l.historia}` } : {}),
      },
    })),
  }

  const gold = '#DCB24A'
  const serif = "'Cormorant Garamond', Georgia, serif"

  return (
    <PublicShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <style>{`
        .lg-todos{margin-top:34px;border-top:1px solid rgba(220,178,74,.25);border-bottom:1px solid rgba(220,178,74,.25)}
        .lg-todos summary{position:relative;list-style:none;cursor:pointer;padding:20px 40px 20px 0}
        .lg-todos summary::-webkit-details-marker{display:none}
        .lg-todos summary::after{content:'+';position:absolute;right:6px;top:50%;transform:translateY(-50%);font-size:28px;font-weight:300;color:${gold}}
        .lg-todos[open] summary::after{content:'–'}
        .lg-todos summary:focus-visible{outline:2px solid ${gold};outline-offset:3px}
        .lg-todos h2{font-family:${serif};font-size:28px;font-weight:500;color:#F6F0E0;line-height:1.1;margin:0 0 5px}
        .lg-todos summary span{font-size:13px;color:rgba(242,237,227,.7)}
        .lg-todos .lg-grid{padding:6px 0 4px}
        .lg-todos>p{margin-bottom:20px}
        .lg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
        .lg-card{position:relative;display:flex;gap:14px;align-items:flex-start;padding:18px;border-radius:16px;
          background:linear-gradient(160deg,rgba(28,59,40,.75),rgba(23,45,33,.55));border:1px solid rgba(220,178,74,.2);
          transition:border-color .2s ease,transform .2s ease}
        .lg-card:hover{border-color:rgba(220,178,74,.55);transform:translateY(-2px)}
        .lg-n{flex:0 0 34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;
          background:radial-gradient(circle at 35% 30%,#F6E3A6,#DCB24A 55%,#A8801F);color:#1C3B28;box-shadow:0 0 0 2px rgba(246,240,224,.15)}
        .lg-tipo{font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${gold}}
        .lg-nom{font-family:${serif};font-size:21px;font-weight:600;color:#F6F0E0;line-height:1.15;margin:2px 0 6px}
        .lg-desc{font-size:13.5px;line-height:1.55;color:rgba(242,237,227,.72);margin:0 0 10px}
        .lg-links{display:flex;gap:14px;flex-wrap:wrap}
        .lg-links a{font-size:13px;font-weight:700;color:${gold};text-decoration:none}
        .lg-links a:hover{text-decoration:underline}
        .mp-b2b{margin-top:48px;border-radius:22px;padding:34px 30px;position:relative;overflow:hidden;
          background:radial-gradient(120% 140% at 100% 0%,rgba(220,178,74,.18),transparent 55%),linear-gradient(135deg,#1C3B28,#142A1D);
          border:1px solid rgba(220,178,74,.4);box-shadow:0 24px 60px rgba(0,0,0,.25)}
        .mp-b2b-eye{font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${gold}}
        .mp-b2b h2{font-family:${serif};font-size:34px;font-weight:500;color:#F6F0E0;line-height:1.1;margin:8px 0 12px}
        .mp-b2b p{color:rgba(242,237,227,.8);line-height:1.65;max-width:60ch;margin:0 0 18px;font-size:15px}
        .mp-b2b ul{list-style:none;padding:0;margin:0 0 24px;display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
        .mp-b2b li{display:flex;gap:10px;align-items:flex-start;color:#F6F0E0;font-size:14px;line-height:1.5}
        .mp-b2b li span{color:${gold};font-weight:800}
        .mp-b2b-btn{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;
          font-weight:800;font-size:15px;padding:13px 26px;border-radius:9999px;text-decoration:none;transition:transform .2s ease,box-shadow .2s ease}
        .mp-b2b-btn:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(220,178,74,.3)}
        .mp-b2b-note{display:block;margin-top:12px;font-size:12.5px;color:rgba(242,237,227,.55)}
      `}</style>
      <Brujula puntos={puntos} />

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '8px 24px 64px' }}>
        <details className="lg-todos">
          <summary>
            <h2>Lo que tienes que ubicar en Malinalco</h2>
            <span>{LUGARES.length} lugares, con su historia</span>
          </summary>
          <div className="lg-grid">
            {LUGARES.map((l) => (
              <article key={l.id} className="lg-card">
                <span className="lg-n"><Icono n={l.grupo} s={18} /></span>
                <div>
                  <div className="lg-tipo">{l.tipo}</div>
                  <h3 className="lg-nom">{l.nombre}</h3>
                  <p className="lg-desc">{l.desc}</p>
                  <div className="lg-links">
                    <a href={`#lugar-${l.id}`}>Ver en el mapa</a>
                    {l.historia && <Link href={`/historias/${l.historia}?ref=mapa`}>Leer la historia →</Link>}
                  </div>
                </div>
              </article>
            ))}
          </div>
          <p style={{ fontSize: 12, color: 'rgba(242,237,227,.45)', marginTop: 14 }}>
            Ubicaciones: © colaboradores de OpenStreetMap.
          </p>
        </details>

        <aside className="mp-b2b">
          <span className="mp-b2b-eye">Para negocios de Malinalco</span>
          <h2>Que te encuentren justo cuando ya están en el pueblo</h2>
          <p>
            Quien abre este mapa ya llegó y está decidiendo a dónde ir. En él solo aparecen los negocios con plan activo en
            En Malinalco: nadie más ocupa ese lugar.
          </p>
          <ul>
            <li><span>✦</span>Tu punto en el mapa con tu horario en vivo: abierto, abre pronto o cerrado.</li>
            <li><span>✦</span>Tu foto, tu insignia y un clic directo a tu ficha completa.</li>
            <li><span>✦</span>Filtros por categoría y “abierto ahora” para que te elijan en el momento.</li>
          </ul>
          <Link href="/#negocios" className="mp-b2b-btn">
            Quiero aparecer en el mapa
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </Link>
          <span className="mp-b2b-note">Incluido en todos los planes.</span>
        </aside>
      </div>
    </PublicShell>
  )
}
