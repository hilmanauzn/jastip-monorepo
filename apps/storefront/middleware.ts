import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Storefront pages are tenant-scoped by hostname. The backend performs the
// authoritative domain lookup; middleware only forwards the resolved host so
// server-side fetches can share it. Unknown hosts are rejected by the API.
export function middleware(request: NextRequest) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  if (!host) return NextResponse.next();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-tenant-host', host.toLowerCase());
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ['/', '/cart', '/checkout', '/order/:path*', '/track', '/track/:path*', '/account/:path*'],
};
