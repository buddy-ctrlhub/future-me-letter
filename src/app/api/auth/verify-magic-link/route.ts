import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { deriveMagicPassword, parseMagicToken } from '@/lib/auth/magic-link'
import { createAdminClient } from '@/lib/supabase/admin'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mspdbqsrzgncrmbtzjse.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_cNzBmL1jQwbUNSODEkunYw_PHswSatR'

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
        return NextResponse.json({
          success: true,
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          session: data.session,
        })
      }
    }

    const tempPw = deriveMagicPassword(email)

    // 1) Try sign in — works if user exists
    const { data: si, error: siErr } = await supabase.auth.signInWithPassword({
      email, password: tempPw,
    })
    if (si?.session) {
      return NextResponse.json({ 
        success: true, 
        access_token: si.session.access_token,
        refresh_token: si.session.refresh_token,
        session: si.session,
      })
    }

    // 2) Sign up — creates user with auto-confirm
    const { data: su, error: suErr } = await supabase.auth.signUp({
      email, password: tempPw,
    })
    if (su?.session) {
      return NextResponse.json({ 
        success: true,
        access_token: su.session.access_token,
        refresh_token: su.session.refresh_token,
        session: su.session,
      })
    }

    // 3) Update password + retry
    const { error: upErr } = await supabase.auth.updateUser({ password: tempPw })
    if (!upErr) {
      const { data: si2 } = await supabase.auth.signInWithPassword({
        email, password: tempPw,
      })
      if (si2?.session) {
        return NextResponse.json({ 
          success: true,
          access_token: si2.session.access_token,
          refresh_token: si2.session.refresh_token,
          session: si2.session,
        })
      }
    }

    return NextResponse.json({ error: 'Anmeldung fehlgeschlagen' }, { status: 500 })
  } catch (error: any) {
    console.error('Verify error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
