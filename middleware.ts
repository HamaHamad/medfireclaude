import createIntlMiddleware from 'next-intl/middleware';
import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { routing } from './i18n/routing';

const handleI18nRouting = createIntlMiddleware(routing);

const PROTECTED_PATTERNS = ['/dashboard', '/upload'];

export async function middleware(request: NextRequest) {
  // ── 1. Supabase auth session refresh ──────────────────────────────────────
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options as Parameters<typeof supabaseResponse.cookies.set>[2])
          );
        },
      },
    }
  );

  // Refresh session — do not remove this call
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ── 2. Guard protected routes ─────────────────────────────────────────────
  const pathname = request.nextUrl.pathname;

  const isProtected = PROTECTED_PATTERNS.some((p) =>
    pathname.match(new RegExp(`^/(en|ar)${p}`))
  );

  if (isProtected && !user) {
    const locale = pathname.split('/')[1] || 'en';
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/auth/login`;
    url.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(url);
  }

  // ── 3. Redirect authenticated users away from auth pages ─────────────────
  const isAuthPage = pathname.match(/^\/(en|ar)\/auth\//);
  if (isAuthPage && user) {
    const locale = pathname.split('/')[1] || 'en';
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
  }

  // ── 4. i18n routing ───────────────────────────────────────────────────────
  const intlResponse = handleI18nRouting(request);

  // Copy Supabase auth cookies into the intl response
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    intlResponse.cookies.set(cookie.name, cookie.value, {
      httpOnly: cookie.httpOnly,
      secure: cookie.secure,
      sameSite: cookie.sameSite as 'lax' | 'strict' | 'none' | undefined,
      maxAge: cookie.maxAge,
      path: cookie.path,
    });
  });

  return intlResponse;
}

export const config = {
  matcher: [
    '/((?!api|_next|_vercel|.*\\..*).*)',
  ],
};
