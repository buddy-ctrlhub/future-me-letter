import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY || 're_LM1HL4Qd_LxsjpCHtw2Ca1M8sJ6Wd6QKm')

function generateToken(email: string): string {
  const ts = Date.now().toString(36)
  const pwHash = Array.from(new TextEncoder().encode('mfm_pw_' + email)).map(b => b.toString(16).padStart(2,'0')).join('').substring(0, 12)
  const raw = `${ts}.${pwHash}.${Buffer.from(email).toString('base64url')}`
  return raw
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json({ error: 'Invalid email' }, { status: 400 })
    }

    const token = generateToken(email)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.messagefutureme.xyz'
    const magicLink = `${appUrl}/auth/magic?token=${encodeURIComponent(token)}`

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#FDF8F3;font-family:Georgia,serif">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding:40px 16px">
              <table width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFBF7;border-radius:24px;border:1px solid #EDE4D8">
                <tr>
                  <td align="center" style="padding:48px 32px 32px">
                    <div style="width:64px;height:64px;border-radius:16px;background:linear-gradient(135deg,#722F37,#8B3A44);display:flex;align-items:center;justify-content:center;margin:0 auto 24px">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    </div>
                    <h1 style="color:#4A3428;font-size:24px;font-weight:700;margin:0 0 8px;font-family:Georgia,serif">Message Future Me</h1>
                    <p style="color:#6B5B4F;font-size:16px;line-height:1.6;margin:0 0 32px">Klicke auf den Button, um dich anzumelden und deine Briefe zu lesen.</p>
                    <a href="${magicLink}" style="display:inline-block;padding:14px 40px;background:linear-gradient(135deg,#722F37,#8B3A44);color:#fff;text-decoration:none;border-radius:14px;font-size:16px;font-weight:600;font-family:Arial,sans-serif">Zu meinen Briefen</a>
                    <p style="color:#8B7355;font-size:13px;margin:24px 0 0;font-style:italic">Dieser Link ist 1 Stunde gültig.</p>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:24px 32px;border-top:1px solid #EDE4D8">
                    <p style="color:#8B7355;font-size:12px;margin:0">Von Alaa. Für dich. Und dein späteres Ich.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `

    await resend.emails.send({
      from: 'Message Future Me <noreply@contact.messagefutureme.xyz>',
      to: email,
      subject: 'Dein Login-Link ist bereit ✨',
      html,
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Send magic link error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
