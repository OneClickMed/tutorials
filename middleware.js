import { NextResponse } from 'next/server';

const PUBLIC_PATHS = new Set(['/', '/login']);
const AUTH_COOKIE_NAME = 'qa_auth';

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const isStaticAsset =
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/videobgs/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    /\.[a-zA-Z0-9]+$/.test(pathname);

  if (isStaticAsset) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname) || pathname === '/tutorials' || pathname.startsWith('/tutorials/')) {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api).*)'],
};
