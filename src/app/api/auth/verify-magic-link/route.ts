import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://mspdbqsrzgncrmbtzjse.supabase.co'
const supabaseAnonKey = 'sb_publishable_cNzBmL1jQwbUNSODEkunYw_PHswSatR'
const ONE_HOUR_MS = 3600000

function verifyToken(token: string): { email: string } | null {
  try {
    const raw = atob(token.replace(/-/g, '+').replace(/_/g, '/'))
    const data = JSON.parse(raw)
    const elapsed = Date.now() - parseInt(data.t, 36)
    if (elapsed > ONE_HOUR_MS) return null
    if (!data.e?.includes('@')) return null
    return { email: data.e }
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
    // Deterministic password based on email
    const pwRaw = btoa('mfm_' + email).substring(0, 20).replace(/[^a-zA-Z0-9]/g, 'x')
    const tempPw = pwRaw + 'Aa1!'

    // 1) Try sign in — works if user exists
    const { data: si, error: siErr } = await supabase.auth.signInWithPassword({
      email, password: tempPw,
    })
    if (si?.session) {
      return NextResponse.json({ 
        success: true, 
        access_token: si.session.access_token,
        refresh_token: si.session.refresh_token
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
        refresh_token: su.session.refresh_token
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
          refresh_token: si2.session.refresh_token
        })
      }
    }

    return NextResponse.json({ error: 'Anmeldung fehlgeschlagen' }, { status: 500 })
  } catch (error: any) {
    console.error('Verify error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
