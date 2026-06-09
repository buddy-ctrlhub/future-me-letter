import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { deriveMagicPassword, parseMagicToken } from '@/lib/auth/magic-link'
import { createAdminClient } from '@/lib/supabase/admin'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mspdbqsrzgncrmbtzjse.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_cNzBmL1jQwbUNSODEkunYw_PHswSatR'

async function respondWithSession(request: NextRequest, session: any) {
  const response = NextResponse.json({
    success: true,
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    session,
  })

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
      return NextResponse.json({ error: 'Token fehlt' }, { status: 400 })
    }

    const payload = parseMagicToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Ungültiger oder abgelaufener Link' }, { status: 401 })
    }

    const { email } = payload
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    const admin = createAdminClient()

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

    const tempPw = deriveMagicPassword(email)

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

    return NextResponse.json({ error: 'Anmeldung fehlgeschlagen' }, { status: 500 })
  } catch (error: any) {
    console.error('Verify error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
