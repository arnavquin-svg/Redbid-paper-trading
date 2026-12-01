import { NextResponse } from 'next/server';
import { verifyToken, COOKIE } from '@/lib/token';
import { rateLimit, clientIp } from '@/lib/ratelimit';

const PROTECTED = ['/dashboard', '/markets', '/stock', '/orders', '/watchlist', '/coach', '/leagues', '/taxes', '/admin'];
const AUTH_PAGES = ['/login', '/signup'];
const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Requests per IP per minute, by API area.
const LIMITS = [
  ['/api/auth/signup', 5, 10 * 60 * 1000],
  ['/api/auth/login', 10, 60 * 1000],
  ['/api/coach', 20, 60 * 1000],
  ['/api/', 120, 60 * 1000],
];

const tooMany = (retryAfter) =>
  NextResponse.json({ error: 'Too many requests. Please wait a moment and try again.' }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });

export async function middleware(req) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/api/')) {
    // CSRF protection: state-changing requests must come from this site's own pages.
    if (UNSAFE.has(req.method)) {
      const origin = req.headers.get('origin');
      const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
      let sameOrigin = false;
      try {
        sameOrigin = !!origin && new URL(origin).host === host;
      } catch { /* malformed origin */ }
      if (!sameOrigin) return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 });
    }
    const ip = clientIp(req);
    const [prefix, limit, windowMs] = LIMITS.find(([p]) => pathname.startsWith(p));
    const r = rateLimit(`${prefix}|${ip}`, limit, windowMs);
    if (!r.ok) return tooMany(r.retryAfter);
    return NextResponse.next();
  }

  const session = await verifyToken(req.cookies.get(COOKIE)?.value);
  if (!session && PROTECTED.some((p) => pathname.startsWith(p))) {
    const url = new URL('/login', req.url);
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }
  if (session && (AUTH_PAGES.includes(pathname) || pathname === '/')) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/signup', '/dashboard/:path*', '/markets/:path*', '/stock/:path*', '/orders/:path*', '/watchlist/:path*', '/coach/:path*', '/leagues/:path*', '/taxes/:path*', '/admin/:path*', '/api/:path*'],
};
