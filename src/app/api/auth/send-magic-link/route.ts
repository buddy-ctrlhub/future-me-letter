import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { generateMagicToken } from '@/lib/auth/magic-link'
import { createRateLimiter } from '@/lib/rate-limit'
import { emailSchema } from '@/lib/schemas'

type MailLanguage = 'de' | 'en' | 'ar'

// Throttle per IP + address: 3 mails per minute is plenty for a human and
// keeps the endpoint from being used as a spam relay or to burn the Resend quota.
const magicLinkLimiter = createRateLimiter({ limit: 3, windowMs: 60_000 })

// User-facing errors stay generic: provider messages (API keys, quotas, ...)
// must never reach the browser.
const publicErrors: Record<MailLanguage, { invalidEmail: string; sendFailed: string; tooMany: string }> = {
  de: {
    invalidEmail: 'Bitte gib eine gültige E-Mail-Adresse ein.',
    sendFailed: 'Die E-Mail konnte gerade nicht gesendet werden. Versuch es in einer Minute noch einmal.',
    tooMany: 'Zu viele Anfragen. Bitte warte eine Minute.',
  },
  en: {
    invalidEmail: 'Please enter a valid email address.',
    sendFailed: 'The email could not be sent right now. Please try again in a minute.',
    tooMany: 'Too many requests. Please wait a minute.',
  },
  ar: {
    invalidEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
    sendFailed: 'تعذر إرسال البريد الآن. حاول مرة أخرى بعد دقيقة.',
    tooMany: 'طلبات كثيرة جداً. يرجى الانتظار دقيقة.',
  },
}

const copy: Record<MailLanguage, {
  subject: string
  intro: string
  button: string
  expiry: string
  ignore: string
  footer: string
}> = {
  de: {
    subject: 'Dein Zugang zu Message Future Me',
    intro: 'Klicke auf den Button, um dich anzumelden und deine Briefe zu lesen.',
    button: 'Zu meinen Briefen',
    expiry: 'Dieser Link ist 1 Stunde gültig.',
    ignore: 'Wenn du diese E-Mail nicht angefordert hast, kannst du sie einfach ignorieren.',
    footer: 'Von Alaa. Für dich. Und dein späteres Ich.',
  },
  en: {
    subject: 'Your access to Message Future Me',
    intro: 'Click the button to sign in and read your letters.',
    button: 'Open my letters',
    expiry: 'This link is valid for 1 hour.',
    ignore: 'If you did not request this email, you can safely ignore it.',
    footer: 'From Alaa. For you. And your future self.',
  },
  ar: {
    subject: 'دخولك إلى Message Future Me',
    intro: 'اضغط على الزر لتسجيل الدخول وقراءة رسائلك.',
    button: 'افتح رسائلي',
    expiry: 'هذا الرابط صالح لمدة ساعة واحدة.',
    ignore: 'إذا لم تطلب هذه الرسالة، يمكنك تجاهلها بأمان.',
    footer: 'من علاء. لك. ولنفسك في المستقبل.',
  },
}

function loginEmailHtml(magicLink: string, language: MailLanguage) {
  const c = copy[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const fontStack = "Georgia,'Noto Naskh Arabic','Times New Roman',serif"

  return `<!DOCTYPE html>
<html lang="${language}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F3EBDF;font-family:${fontStack}">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
    <tr>
      <td align="center" style="padding:48px 16px">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;background:#FFFBF7;border-radius:22px;border:1px solid #EDE4D8;box-shadow:0 18px 44px rgba(74,52,40,0.16)">
          <tr>
            <td align="center" style="padding:52px 36px 36px">
              <div style="width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#722F37,#8B3A44);margin:0 auto 24px;line-height:64px;text-align:center">
                <span style="font-size:30px;line-height:64px">&#9993;</span>
              </div>
              <h1 style="color:#4A3428;font-size:25px;font-weight:700;margin:0 0 10px;font-family:${fontStack}">Message Future Me</h1>
              <p style="color:#6B5B4F;font-size:16px;line-height:1.65;margin:0 0 32px">${c.intro}</p>
              <a href="${magicLink}" style="display:inline-block;padding:15px 44px;background:linear-gradient(135deg,#722F37,#8B3A44);color:#ffffff;text-decoration:none;border-radius:14px;font-size:16px;font-weight:600;font-family:Arial,'Noto Naskh Arabic',sans-serif">${c.button}</a>
              <p style="color:#8B7355;font-size:13px;margin:26px 0 0;font-style:italic">${c.expiry}</p>
              <p style="color:#A89580;font-size:12px;margin:10px 0 0">${c.ignore}</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:24px 36px;border-top:1px solid #EDE4D8">
              <p style="color:#8B7355;font-size:12px;margin:0">${c.footer}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export async function POST(request: NextRequest) {
  let language: MailLanguage = 'de'

  try {
    const body = await request.json()
    const email = body?.email
    if (body?.language === 'en' || body?.language === 'ar') {
      language = body.language
    }

    if (!email || typeof email !== 'string' || !emailSchema.safeParse(email).success) {
      return NextResponse.json({ error: publicErrors[language].invalidEmail }, { status: 400 })
    }

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || request.headers.get('x-real-ip')
      || 'unknown'
    const { allowed, retryAfterMs } = magicLinkLimiter(`${ip}:${email.toLowerCase()}`)
    if (!allowed) {
      return NextResponse.json(
        { error: publicErrors[language].tooMany },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) } },
      )
    }

    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      console.error('Send magic link error: RESEND_API_KEY is not configured')
      return NextResponse.json({ error: publicErrors[language].sendFailed }, { status: 500 })
    }

    const token = generateMagicToken(email)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.messagefutureme.xyz'
    const magicLink = `${appUrl}/auth/magic?token=${encodeURIComponent(token)}`

    const resend = new Resend(apiKey)
    const { error } = await resend.emails.send({
      from: 'Message Future Me <noreply@contact.messagefutureme.xyz>',
      to: email,
      subject: copy[language].subject,
      html: loginEmailHtml(magicLink, language),
    })

    if (error) {
      console.error('Send magic link error:', error)
      return NextResponse.json({ error: publicErrors[language].sendFailed }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Send magic link error:', error)
    return NextResponse.json({ error: publicErrors[language].sendFailed }, { status: 500 })
  }
}
