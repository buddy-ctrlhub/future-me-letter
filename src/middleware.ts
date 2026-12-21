import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const protectedRoutes = ['/dashboard']
  const isProtected = protectedRoutes.some(route => pathname.startsWith(route))

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Test mode bypass for development ONLY
  const isTestMode = process.env.NODE_ENV !== 'production' && (
    request.cookies.get('test-mode')?.value === 'true' ||
    request.nextUrl.searchParams.get('test') === '1'
  )

  if (!supabaseUrl || !supabaseAnonKey) {
    // A missing env must not 500 every route: fail closed on protected pages
    // and let public ones (including /auth) render something useful.
    console.error('Supabase env is missing: NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY')
    return isProtected && !isTestMode
      ? NextResponse.redirect(new URL('/auth', request.url))
      : NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  if (isProtected && !user && !isTestMode) {
    return NextResponse.redirect(new URL('/auth', request.url))
  }

  // Redirect test mode users from auth to dashboard
  if (pathname.startsWith('/auth') && isTestMode) {
    return NextResponse.redirect(new URL('/dashboard?test=1', request.url))
  }

  if (pathname.startsWith('/auth') && user && !pathname.includes('reset-password')) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
