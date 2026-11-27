import { SITE_URL } from '@/lib/site';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: ['/', '/login', '/signup', '/privacy'], disallow: ['/api/', '/dashboard', '/markets', '/stock', '/orders', '/watchlist', '/coach', '/leagues', '/taxes'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
