/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: '/validacao/diarias', destination: '/diarias', permanent: false },
      { source: '/validacao/vales', destination: '/vales', permanent: false },
      { source: '/validacao', destination: '/diarias', permanent: false },
      { source: '/validacoes', destination: '/diarias', permanent: false },
      { source: '/ponto-direto', destination: '/diarias', permanent: false },
      { source: '/bordero', destination: '/fechamento', permanent: false },
      { source: '/setup', destination: '/cadastros', permanent: false },
      { source: '/relatorio-gerencial', destination: '/relatorios', permanent: false },
      { source: '/whatsapp', destination: '/whatsapp-bot', permanent: false },
      { source: '/pitwall', destination: '/', permanent: false },
      { source: '/config-geral', destination: '/cadastros', permanent: false },
      { source: '/configuracoes', destination: '/cadastros', permanent: false },
      { source: '/ajuda', destination: '/', permanent: false },
      { source: '/chaves-autorizacao', destination: '/cadastros', permanent: false },
    ];
  },
  webpack: (config) => {
    if (process.env.CF_BUILD === '1') {
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        sharp: false,
      };
    }
    return config;
  },
};

export default nextConfig;
