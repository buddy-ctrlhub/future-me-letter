import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const error = requestUrl.searchParams.get('error')
  const errorCode = requestUrl.searchParams.get('error_code')

  // Handle errors
  if (error || errorCode) {
    const message =
      errorCode === 'otp_expired'
        ? 'Der Link ist abgelaufen. Bitte fordere einen neuen an.'
        : errorCode === 'already_claimed'
        ? 'Dieser Link wurde bereits verwendet.'
        : error || 'Authentifizierung fehlgeschlagen'

    return NextResponse.redirect(
      new URL(`/auth?error=${encodeURIComponent(message)}`, request.url)
    )
  }

  // Handle code exchange
  if (code) {
    const supabase = await createClient()
    
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (exchangeError || !data.session) {
      return NextResponse.redirect(
        new URL(`/auth?error=${encodeURIComponent(exchangeError?.message || 'Session fehlgeschlagen')}`, request.url)
      )
    }

    // Success - redirect to dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // No code - redirect to auth
  return NextResponse.redirect(new URL('/auth', request.url))
}