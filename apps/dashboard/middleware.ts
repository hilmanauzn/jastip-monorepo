import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get('access_token')?.value;
  const isProtected =
    path.startsWith('/admin') || path.startsWith('/rejastiper') || path.startsWith('/super-admin');

  if (isProtected && !token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', path);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/login', '/select-tenant', '/admin/:path*', '/rejastiper/:path*', '/super-admin/:path*'],
};
