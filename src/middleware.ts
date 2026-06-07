import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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
  const { pathname } = request.nextUrl

  // Test mode bypass for development ONLY
  const isTestMode = process.env.NODE_ENV !== 'production' && (
    request.cookies.get('test-mode')?.value === 'true' ||
    request.nextUrl.searchParams.get('test') === '1'
  )

  const protectedRoutes = ['/dashboard', '/capsule/new', '/capsule/']
  const isProtected = protectedRoutes.some(route => pathname.startsWith(route))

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
