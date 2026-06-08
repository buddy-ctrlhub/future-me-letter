import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY || 're_LM1HL4Qd_LxsjpCHtw2Ca1M8sJ6Wd6QKm')

// Simple token generation using crypto
function generateToken(email: string): string {
  const timestamp = Date.now().toString(36)
  const random = crypto.randomUUID().replace(/-/g, '')
  const payload = Buffer.from(JSON.stringify({ email, ts: timestamp, r: random })).toString('base64url')
  return payload
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json({ error: 'Invalid email' }, { status: 400 })
    }

    const token = generateToken(email)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.messagefutureme.xyz'
    const magicLink = `${appUrl}/auth/magic?token=${token}`
    
    // Send via Resend API
    const emailResult = await resend.emails.send({
      from: 'Message Future Me <noreply@contact.messagefutureme.xyz>',
      to: email,
      subject: 'Dein Login-Link ist bereit',
      html: `
        <div style="font-family:Arial;max-width:480px;margin:0 auto;padding:24px">
          <h2 style="color:#722F37">Message Future Me</h2>
          <p style="color:#333;line-height:1.6">Klick auf den Button um dich anzumelden:</p>
          <a href="${magicLink}" 
             style="display:inline-block;padding:12px 32px;background:#722F37;color:#fff;
                    text-decoration:none;border-radius:12px;font-weight:bold;margin:16px 0">
            Zu meinen Briefen
          </a>
          <p style="color:#999;font-size:12px">Dieser Link ist 1 Stunde gültig.</p>
        </div>
      `
    })

    return NextResponse.json({ 
      success: true, 
      message: 'Magic link sent'
    })
  } catch (error: any) {
    console.error('Send magic link error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
