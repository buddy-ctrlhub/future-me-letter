import { Resend } from 'resend'
import { escapeHtml } from './html'

type MailLanguage = 'de' | 'en' | 'ar'

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not configured')
  }
  return new Resend(process.env.RESEND_API_KEY)
}

async function sendEmail({ to, subject, html, text }: { to: string, subject: string, html: string, text?: string }) {
  try {
    const { data, error } = await getResend().emails.send({
      from: 'Message Future Me <noreply@contact.messagefutureme.xyz>',
      to,
      subject,
      html,
      text,
    })
    if (error) throw error
    return { success: true, id: data?.id }
  } catch (err: any) {
    console.error('Email error:', err)
    return { success: false, error: err.message }
  }
}

const fontStack = "Georgia, 'Noto Naskh Arabic', 'Times New Roman', serif"
const buttonFontStack = "Arial, 'Noto Naskh Arabic', sans-serif"

// Shared card shell so all transactional emails look like one product.
function emailShell({ language, title, body }: { language: MailLanguage, title: string, body: string }) {
  const dir = language === 'ar' ? 'rtl' : 'ltr'

  return `
<!DOCTYPE html>
<html lang="${language}" dir="${dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; font-family: ${fontStack}; background: #F5EDE4; direction: ${dir};">

  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background: #F5EDE4; padding: 48px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 560px; background: #FFFBF7; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 50px rgba(74, 52, 40, 0.14);">

          <tr>
            <td style="background: linear-gradient(135deg, #5A1E24 0%, #722F37 100%); padding: 48px 36px; text-align: center;">
              <h1 style="margin: 0; color: #F9F3E6; font-size: 28px; font-weight: 700; font-family: ${fontStack}; letter-spacing: 0.5px;">
                Message Future Me
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding: 48px 40px;">
              ${body}
            </td>
          </tr>

          <tr>
            <td style="background: #EDE4D8; padding: 24px 36px; text-align: center;">
              <p style="margin: 0; color: #6B5B4F; font-size: 13px; letter-spacing: 0.3px;">
                Message Future Me · <a href="https://www.messagefutureme.xyz" style="color: #722F37; text-decoration: none; font-weight: 500;">messagefutureme.xyz</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

</body>
</html>
  `
}

function ctaButton(href: string, label: string) {
  return `
    <p style="margin: 0 0 32px 0; text-align: center;">
      <a href="${href}" style="display: inline-block; padding: 14px 48px; background: linear-gradient(135deg, #5A1E24 0%, #722F37 100%); color: #F9F3E6; text-decoration: none; border-radius: 18px; font-size: 16px; font-weight: 600; font-family: ${buttonFontStack}; letter-spacing: 0.3px; box-shadow: 0 8px 16px rgba(90, 30, 36, 0.2);">
        ${label}
      </a>
    </p>
  `
}

// Capsule Delivered Email — announces the letter, never contains it.
export async function sendCapsuleDeliveredEmail(email: string, capsuleTitle: string, capsuleId: string, createdAt: string, language: MailLanguage = 'de') {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.messagefutureme.xyz'
  const capsuleUrl = `${appUrl}/capsule/${capsuleId}`

  const translations: Record<MailLanguage, {
    subject: string, headline: string, writtenOn: string, canRead: string, protectedNote: string, button: string
  }> = {
    de: {
      subject: 'Dein Brief ist angekommen',
      headline: 'Dein Brief ist angekommen',
      writtenOn: `Am <strong>${createdAt}</strong> hast du dir selbst geschrieben.`,
      canRead: 'Heute ist der Tag, an dem du ihn wieder öffnen darfst.',
      protectedNote: 'Der Inhalt bleibt geschützt, bis du das Siegel in der App brichst.',
      button: 'Brief öffnen',
    },
    en: {
      subject: 'Your time capsule has arrived',
      headline: 'Your letter has arrived',
      writtenOn: `On <strong>${createdAt}</strong> you wrote to yourself.`,
      canRead: 'Today is the day you may open it again.',
      protectedNote: 'The contents stay protected until you break the seal in the app.',
      button: 'Open the letter',
    },
    ar: {
      subject: 'وصلت كبسولتك الزمنية',
      headline: 'وصلت رسالتك',
      writtenOn: `في <strong>${createdAt}</strong> كتبت لنفسك.`,
      canRead: 'اليوم هو اليوم الذي يمكنك فيه فتحها من جديد.',
      protectedNote: 'يبقى المحتوى محفوظاً حتى تكسر الختم داخل التطبيق.',
      button: 'افتح الرسالة',
    },
  }

  const t = translations[language]
  const body = `
    <h2 style="margin: 0 0 20px 0; color: #4A3428; font-size: 24px; text-align: center; font-family: ${fontStack};">
      ${t.headline}
    </h2>
    <div style="width: 60px; height: 3px; background: #D4A574; margin: 0 auto 28px; border-radius: 2px;"></div>
    <p style="margin: 0 0 16px 0; color: #6B5B4F; font-size: 16px; line-height: 1.65; text-align: center;">
      ${t.writtenOn}
    </p>
    <p style="margin: 0 0 24px 0; color: #6B5B4F; font-size: 16px; line-height: 1.65; text-align: center;">
      ${t.canRead}
    </p>
    <p style="margin: 0 0 24px 0; color: #4A3428; font-size: 19px; text-align: center; font-family: ${fontStack}; font-weight: bold;">
      „${escapeHtml(capsuleTitle)}"
    </p>
    <p style="margin: 0 0 28px 0; color: #8B7355; font-size: 14px; text-align: center; font-style: italic;">
      ${t.protectedNote}
    </p>
    ${ctaButton(capsuleUrl, t.button)}
  `

  return sendEmail({
    to: email,
    subject: t.subject,
    html: emailShell({ language, title: t.subject, body }),
    text: `${t.headline}\n\n„${capsuleTitle}"\n\n${t.button}: ${capsuleUrl}`,
  })
}

// Capsule Reminder Email — a quiet nudge 7 days and 1 day before delivery.
export async function sendCapsuleReminderEmail(email: string, capsuleTitle: string, daysUntil: number, isUrgent: boolean, language: 'de' | 'en' | 'ar' = 'de') {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.messagefutureme.xyz'
  const dashboardUrl = `${appUrl}/dashboard`

  const translations: Record<MailLanguage, {
    subject7: string, subject1: string, headline: string, intro: string, daysLabel: string, dayWord: string, daysWord: string, button: string
  }> = {
    de: {
      subject7: 'Ein kleiner Gruß aus deinem Brief',
      subject1: 'Morgen ist der Tag',
      headline: 'Die Zeit vergeht, aber dein Brief bleibt.',
      intro: 'Dein vergangenes Ich hat schon damals an dich gedacht.',
      daysLabel: 'Noch zu warten',
      dayWord: 'Tag',
      daysWord: 'Tage',
      button: 'Zum Dashboard',
    },
    en: {
      subject7: 'A small note from your letter',
      subject1: 'Tomorrow is the day',
      headline: 'Time passes, but your letter stays.',
      intro: 'Your past self was already thinking of you.',
      daysLabel: 'Still to wait',
      dayWord: 'day',
      daysWord: 'days',
      button: 'Open dashboard',
    },
    ar: {
      subject7: 'تحية صغيرة من رسالتك',
      subject1: 'غداً هو اليوم',
      headline: 'الوقت يمضي، لكن رسالتك باقية.',
      intro: 'نفسك في الماضي كانت تفكر فيك منذ ذلك الحين.',
      daysLabel: 'المتبقي من الانتظار',
      dayWord: 'يوم',
      daysWord: 'أيام',
      button: 'إلى لوحة التحكم',
    },
  }

  const t = translations[language]
  const subject = isUrgent ? t.subject1 : t.subject7
  const daysText = `${daysUntil} ${daysUntil === 1 ? t.dayWord : t.daysWord}`

  const body = `
    <h2 style="margin: 0 0 20px 0; color: #4A3428; font-size: 24px; text-align: center; font-family: ${fontStack};">
      ${t.headline}
    </h2>
    <div style="width: 60px; height: 3px; background: #D4A574; margin: 0 auto 28px; border-radius: 2px;"></div>
    <p style="margin: 0 0 24px 0; color: #6B5B4F; font-size: 16px; line-height: 1.65; text-align: center;">
      ${t.intro}
    </p>
    <div style="background: linear-gradient(135deg, #5A1E24 0%, #722F37 100%); border-radius: 18px; padding: 26px; margin: 0 0 28px 0; text-align: center; box-shadow: 0 8px 16px rgba(90, 30, 36, 0.15);">
      <p style="margin: 0 0 8px; color: rgba(249, 243, 230, 0.9); font-size: 12px; text-transform: uppercase; letter-spacing: 1.2px; font-weight: 600;">
        ${t.daysLabel}
      </p>
      <p style="margin: 0; color: #F9F3E6; font-family: ${fontStack}; font-size: 36px; font-weight: 700; letter-spacing: -0.5px;">
        ${daysText}
      </p>
    </div>
    <p style="margin: 0 0 28px 0; color: #4A3428; font-size: 18px; text-align: center; font-family: ${fontStack}; font-weight: bold;">
      „${escapeHtml(capsuleTitle)}"
    </p>
    ${ctaButton(dashboardUrl, t.button)}
  `

  return sendEmail({
    to: email,
    subject,
    html: emailShell({ language, title: subject, body }),
    text: `${t.headline}\n\n„${capsuleTitle}" — ${t.daysLabel}: ${daysText}\n\n${t.button}: ${dashboardUrl}`,
  })
}
