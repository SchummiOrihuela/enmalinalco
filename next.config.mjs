/** @type {import('next').NextConfig} */
const nextConfig = {
  // Miniaturas del mapa (src/lib/miniatura.js): las fotos de los negocios pesan hasta 2 MB.
  // Los mismos dominios van en HOSTS de ese archivo.
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'gxazwahgmxqjzulylmnd.supabase.co', pathname: '/storage/v1/object/public/**' },
      { protocol: 'https', hostname: 'www.canteraycalma.com', pathname: '/images/**' },
    ],
  },
  // 301 permanente de www -> apex para evitar contenido duplicado en Google.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.enmalinalco.com' }],
        destination: 'https://enmalinalco.com/:path*',
        permanent: true,
      },
      { source: '/categoria/ecoturismo-aventura', destination: '/categoria/ecoturismo', permanent: true },
      { source: '/categoria/ecoturismo-y-aventura', destination: '/categoria/ecoturismo', permanent: true },
    ];
  },
};

export default nextConfig;
