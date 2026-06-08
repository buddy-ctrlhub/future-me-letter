import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://mspdbqsrzgncrmbtzjse.supabase.co'
const supabaseAnonKey = 'sb_publishable_cNzBmL1jQwbUNSODEkunYw_PHswSatR'

const ONE_HOUR_MS = 3600000

function verifyAndDecodeToken(token: string): { email: string } | null {
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64url').toString())
    const elapsed = Date.now() - parseInt(decoded.ts, 36)
    if (elapsed > ONE_HOUR_MS) return null
    if (!decoded.email?.includes('@')) return null
    return { email: decoded.email }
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

    const payload = verifyAndDecodeToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Ungültiger oder abgelaufener Link' }, { status: 401 })
    }

    const { email } = payload
    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Generate a random password for this login session
    const tempPassword = 'tmp_' + crypto.randomUUID().replace(/-/g, '').substring(0, 16)

    // Try to sign in (user might already exist)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: tempPassword,
    })

    if (signInError?.message?.includes('Invalid login credentials')) {
      // User doesn't exist yet - sign up with temp password
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password: tempPassword,
      })

      if (signUpError) {
        return NextResponse.json({ error: signUpError.message }, { status: 500 })
      }

      // If signup didn't auto-create a session (email confirmation needed),
      // try signing in anyway
      if (!signUpData?.session) {
        const { error: retrySignIn } = await supabase.auth.signInWithPassword({
          email,
          password: tempPassword,
        })
        if (retrySignIn) {
          return NextResponse.json({ error: 'Anmeldung fehlgeschlagen' }, { status: 500 })
        }
      }
    } else if (signInError) {
      // Some other error - update password and try again
      const { error: updateError } = await supabase.auth.updateUser({
        password: tempPassword,
      })
      
      if (!updateError) {
        const { error: finalSignIn } = await supabase.auth.signInWithPassword({
          email,
          password: tempPassword,
        })
        if (finalSignIn) {
          return NextResponse.json({ error: 'Anmeldung fehlgeschlagen' }, { status: 500 })
        }
      } else {
        return NextResponse.json({ error: signInError.message }, { status: 500 })
      }
    }

    return NextResponse.json({ success: true, redirect: '/dashboard' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
