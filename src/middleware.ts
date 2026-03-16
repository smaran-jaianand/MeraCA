import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  const isAuthPage    = ['/auth/login', '/auth/signup', '/auth/callback'].some(p => pathname.startsWith(p));
  const isVerifyPhone = pathname === '/auth/verify-phone';
  const isConnectPage = pathname === '/connect-account';

  // 1. No session
  if (!user) {
    if (!isAuthPage) {
      return NextResponse.redirect(new URL('/auth/login', request.url));
    }
    return supabaseResponse;
  }

  // 2. Session but phone not verified
  const phoneVerified = !!user.phone_confirmed_at;
  if (!phoneVerified) {
    if (!isVerifyPhone) return NextResponse.redirect(new URL('/auth/verify-phone', request.url));
    return supabaseResponse;
  }

  // 3. Phone verified but no AA bank connection
  const aaConnected = !!request.cookies.get('aa_connected')?.value;
  if (!aaConnected) {
    const isApiRoute = pathname.startsWith('/api/');
    if (!isConnectPage && !isApiRoute) return NextResponse.redirect(new URL('/connect-account', request.url));
    return supabaseResponse;
  }

  // 4. Fully set up — bounce off auth / connect pages
  if (isAuthPage || isVerifyPhone || isConnectPage) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
