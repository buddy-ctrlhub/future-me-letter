import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { deriveMagicPassword, parseMagicToken } from '@/lib/auth/magic-link'
import { createAdminClient } from '@/lib/supabase/admin'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Only these messages ever reach the browser — internal auth reasons stay in the logs.
const publicVerifyErrors = {
  missingToken: 'Token fehlt',
  invalidToken: 'Ungültiger oder abgelaufener Link',
  failed: 'Anmeldung fehlgeschlagen. Fordere einen neuen Link an.',
} as const

async function respondWithSession(request: NextRequest, session: any) {
  // The session lives in httpOnly cookies only. Handing tokens back in the
  // JSON body would expose them to any XSS on the page.
  const response = NextResponse.json({ success: true })

  const serverSupabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  await serverSupabase.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  })

  return response
}

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()
    if (!token) {
      return NextResponse.json({ error: publicVerifyErrors.missingToken }, { status: 400 })
    }

    const payload = parseMagicToken(token)
    if (!payload) {
      return NextResponse.json({ error: publicVerifyErrors.invalidToken }, { status: 401 })
    }

    const { email } = payload
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    const admin = createAdminClient()

    // Single use: the token is a stateless HMAC, so reserve its hash before
    // doing anything with it. A second use hits the primary key.
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const { error: reserveError } = await admin.from('magic_tokens').insert({ token_hash: tokenHash })
    if (reserveError) {
      if (reserveError.code === '23505') {
        return NextResponse.json({ error: publicVerifyErrors.invalidToken }, { status: 401 })
      }
      // Infra problem (e.g. migration not applied): never lock users out
      // because of it - log loudly and continue.
      console.error('Magic token reservation failed:', reserveError.message)
    }

    const generated = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    })

    const emailOtp = generated.data.properties?.email_otp
    if (emailOtp) {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: emailOtp,
        type: 'magiclink',
      })

      if (!error && data.session) {
        return respondWithSession(request, data.session)
      }
    }

    // Legacy password fallback: off by default. The deterministic password is
    // derived from the email + a shared secret, so a leaked secret compromises
    // every account it ever created. Only enable it explicitly.
    const allowPasswordFallback = process.env.MAGIC_LINK_PASSWORD_FALLBACK === '1'
    let tempPw: string | null = null
    if (allowPasswordFallback) {
      try {
        tempPw = deriveMagicPassword(email)
      } catch {
        // MAGIC_LINK_PASSWORD_SECRET not configured
      }
    }

    if (tempPw) {
      // 1) Try sign in — works if user exists
      const { data: si, error: siErr } = await supabase.auth.signInWithPassword({
        email, password: tempPw,
      })
      if (si?.session) {
        return respondWithSession(request, si.session)
      }

      // 2) Sign up — creates user with auto-confirm
      const { data: su, error: suErr } = await supabase.auth.signUp({
        email, password: tempPw,
      })
      if (su?.session) {
        return respondWithSession(request, su.session)
      }

      // 3) Update password + retry
      const { error: upErr } = await supabase.auth.updateUser({ password: tempPw })
      if (!upErr) {
        const { data: si2 } = await supabase.auth.signInWithPassword({
          email, password: tempPw,
        })
        if (si2?.session) {
          return respondWithSession(request, si2.session)
        }
      }

      console.error('Verify error: password fallback failed', { siErr: siErr?.message, suErr: suErr?.message })
    }

    return NextResponse.json({ error: publicVerifyErrors.failed }, { status: 500 })
  } catch (error) {
    console.error('Verify error:', error)
    return NextResponse.json({ error: publicVerifyErrors.failed }, { status: 500 })
  }
}
