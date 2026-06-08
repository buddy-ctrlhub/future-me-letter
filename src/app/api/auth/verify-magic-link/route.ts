import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://mspdbqsrzgncrmbtzjse.supabase.co'
const supabaseAnonKey = 'sb_publishable_cNzBmL1jQwbUNSODEkunYw_PHswSatR'
const ONE_HOUR_MS = 3600000

function verifyToken(token: string): { email: string } | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const ts = parseInt(parts[0], 36)
    const email = Buffer.from(parts[2], 'base64url').toString()
    if (Date.now() - ts > ONE_HOUR_MS) return null
    if (!email.includes('@')) return null
    return { email }
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()
    if (!token) {
      return NextResponse.json({ error: 'Token fehlt' }, { status: 400 })
    }

    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Ungültiger oder abgelaufener Link' }, { status: 401 })
    }

    const { email } = payload
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    const tempPw = 'mfm_' + crypto.randomUUID().replace(/-/g, '').substring(0, 16)

    // 1) Try sign in — works if user exists with password
    const { data: si, error: siErr } = await supabase.auth.signInWithPassword({
      email, password: tempPw,
    })
    if (si?.session) {
      return NextResponse.json({ success: true })
    }

    // 2) Sign up — creates user with auto-confirm
    const { data: su, error: suErr } = await supabase.auth.signUp({
      email, password: tempPw,
    })
    if (su?.session) {
      return NextResponse.json({ success: true })
    }
    if (suErr && !suErr.message?.includes('already')) {
      return NextResponse.json({ error: suErr.message }, { status: 500 })
    }

    // 3) If signUp said user exists but signIn failed, update password and retry
    const { error: upErr } = await supabase.auth.updateUser({ password: tempPw })
    if (!upErr) {
      const { data: si2 } = await supabase.auth.signInWithPassword({
        email, password: tempPw,
      })
      if (si2?.session) {
        return NextResponse.json({ success: true })
      }
    }

    // 4) Last resort — try magic link flow directly (works if user was invited)
    const { error: otpErr } = await supabase.auth.signInWithOtp({ email })
    if (!otpErr) {
      return NextResponse.json({ success: true, checkEmail: true })
    }

    return NextResponse.json({ error: 'Anmeldung fehlgeschlagen' }, { status: 500 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
