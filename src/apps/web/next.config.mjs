/** @type {import('next').NextConfig} */
const serviceUrl = (envName, fallback) => process.env[envName] ?? fallback;

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const auth = serviceUrl('AUTH_SERVICE_URL', 'http://localhost:3001');
    const patron = serviceUrl('PATRON_SERVICE_URL', 'http://localhost:3002');
    const catalog = serviceUrl('CATALOG_SERVICE_URL', 'http://localhost:3003');
    const circulation = serviceUrl('CIRCULATION_SERVICE_URL', 'http://localhost:3004');
    const fine = serviceUrl('FINE_SERVICE_URL', 'http://localhost:3005');
    const notification = serviceUrl('NOTIFICATION_SERVICE_URL', 'http://localhost:3006');
    const report = serviceUrl('REPORT_SERVICE_URL', 'http://localhost:3007');

    return [
      { source: '/api/auth/:path*', destination: `${auth}/api/auth/:path*` },
      { source: '/api/users/:path*', destination: `${auth}/api/users/:path*` },
      { source: '/api/patrons/:path*', destination: `${patron}/api/patrons/:path*` },
      { source: '/api/books/:path*', destination: `${catalog}/api/books/:path*` },
      { source: '/api/book-copies/:path*', destination: `${catalog}/api/book-copies/:path*` },
      { source: '/api/catalog/:path*', destination: `${catalog}/api/catalog/:path*` },
      { source: '/api/loans/:path*', destination: `${circulation}/api/loans/:path*` },
      { source: '/api/reservations/:path*', destination: `${circulation}/api/reservations/:path*` },
      { source: '/api/fines/:path*', destination: `${fine}/api/fines/:path*` },
      { source: '/api/payments/:path*', destination: `${fine}/api/payments/:path*` },
      { source: '/api/notifications/:path*', destination: `${notification}/api/notifications/:path*` },
      { source: '/api/reports/:path*', destination: `${report}/api/reports/:path*` },
    ];
  },
};

export default nextConfig;
