/** @type {import('next').NextConfig} */

// Fotos subidas desde el panel: viven en el bucket product-images de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig = {
  images: {
    remotePatterns: supabaseUrl
      ? [
          {
            protocol: 'https',
            hostname: new URL(supabaseUrl).hostname,
            pathname: '/storage/v1/object/public/product-images/**',
          },
        ]
      : [],
  },
};

module.exports = nextConfig;
