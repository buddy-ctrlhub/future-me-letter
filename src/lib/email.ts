import { Resend } from 'resend'
import { escapeHtml } from './html'

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    // Fail loudly: a missing key must show up as a delivery failure in the
    // cron results instead of silently producing broken Resend calls.
    throw new Error('RESEND_API_KEY is not configured')
  }
  return new Resend(process.env.RESEND_API_KEY)
}

interface SendCapsuleEmailParams {
  capsule: {
    id: string
    title: string | null
    content: string
    delivery_date: string
    created_at: string
  }
  recipientEmail: string
  language?: 'de' | 'en' | 'ar'
}

// The delivery email deliberately does NOT contain the letter itself.
// The letter stays sealed until the reader opens it in the app — that
// unlock ritual is the heart of the product.
export async function sendCapsuleEmail({
  capsule,
  recipientEmail,
  language = 'de'
}: SendCapsuleEmailParams): Promise<{ success: boolean; error?: string }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.messagefutureme.xyz'
  const capsuleUrl = `${appUrl}/capsule/${capsule.id}`
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const fontStack = "Georgia, 'Noto Naskh Arabic', 'Times New Roman', serif"

  const translations = {
    de: {
      subject: 'Dein Brief ist angekommen',
      headline: 'Dein Brief ist angekommen',
      intro: 'Vor einiger Zeit hast du dir selbst geschrieben. Heute ist der Tag, an dem du den Brief öffnen darfst.',
      protectedNote: 'Der Inhalt bleibt geschützt, bis du das Siegel in der App brichst.',
      openButton: 'Brief öffnen',
      footer: 'Diese E-Mail wurde dir von Message Future Me geschickt.',
      quote: '„Ein Brief aus der Vergangenheit, geschrieben von dir, für dich."',
    },
    en: {
      subject: 'Your letter has arrived',
      headline: 'Your letter has arrived',
      intro: 'Some time ago you wrote a letter to yourself. Today is the day you may open it.',
      protectedNote: 'The contents stay protected until you break the seal in the app.',
      openButton: 'Open the letter',
      footer: 'This email was sent by Message Future Me.',
      quote: '"A letter from the past, written by you, for you."',
    },
    ar: {
      subject: 'وصلت رسالتك',
      headline: 'وصلت رسالتك',
      intro: 'قبل فترة كتبت رسالة لنفسك. اليوم هو اليوم الذي يمكنك فيه فتحها.',
      protectedNote: 'يبقى المحتوى محفوظاً حتى تكسر الختم داخل التطبيق.',
      openButton: 'افتح الرسالة',
      footer: 'تم إرسال هذه الرسالة من Message Future Me.',
      quote: '«رسالة من الماضي، كتبتها أنت، من أجلك.»',
    }
  }

  const t = translations[language]
  const subjectTitle = capsule.title?.replace(/[\r\n]+/g, ' ').trim()
  const text = [
    t.headline,
    '',
    t.intro,
    capsule.title ? `„${capsule.title}"` : '',
    t.protectedNote,
    '',
    `${t.openButton}: ${capsuleUrl}`,
  ].filter(Boolean).join('\n')

  try {
    const { error } = await getResend().emails.send({
      from: 'Message Future Me <noreply@contact.messagefutureme.xyz>',
      to: recipientEmail,
      subject: subjectTitle ? `${t.subject}: ${subjectTitle}` : t.subject,
      text,
      html: `
<!DOCTYPE html>
<html lang="${language}" dir="${dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t.subject}</title>
</head>
<body style="margin: 0; padding: 0; font-family: ${fontStack}; background-color: #F3EBDF; direction: ${dir};">

  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #F3EBDF; padding: 48px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 560px; background-color: #FFFBF7; border-radius: 22px; overflow: hidden; box-shadow: 0 18px 44px rgba(74, 52, 40, 0.16);">

          <tr>
            <td style="background: linear-gradient(135deg, #722F37 0%, #8B3A44 100%); padding: 40px 30px; text-align: center;">
              <h1 style="margin: 0; color: #FFFFFF; font-size: 28px; font-weight: bold; font-family: ${fontStack};">
                Message Future Me
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding: 44px 36px;">
              <h2 style="margin: 0 0 20px 0; color: #4A3428; font-size: 24px; text-align: center; font-family: ${fontStack};">
                ${t.headline}
              </h2>

              <div style="width: 60px; height: 3px; background-color: #D4A574; margin: 0 auto 30px; border-radius: 2px;"></div>

              <p style="margin: 0 0 24px 0; color: #6B5B4F; font-size: 16px; line-height: 1.65; text-align: center;">
                ${t.intro}
              </p>

              ${capsule.title ? `
              <p style="margin: 0 0 24px 0; color: #4A3428; font-size: 19px; line-height: 1.5; text-align: center; font-family: ${fontStack}; font-weight: bold;">
                „${escapeHtml(capsule.title)}"
              </p>
              ` : ''}

              <p style="margin: 0 0 32px 0; color: #8B7355; font-size: 14px; line-height: 1.6; text-align: center; font-style: italic;">
                ${t.protectedNote}
              </p>

              <p style="margin: 0 0 32px 0; text-align: center;">
                <a href="${capsuleUrl}" style="display: inline-block; padding: 16px 44px; background: linear-gradient(135deg, #722F37 0%, #8B3A44 100%); color: #FFFFFF; text-decoration: none; border-radius: 14px; font-size: 17px; font-weight: 600; font-family: Arial, 'Noto Naskh Arabic', sans-serif;">
                  ${t.openButton}
                </a>
              </p>

              <p style="margin: 0; color: #8B7355; font-size: 14px; text-align: center; font-style: italic;">
                ${t.quote}
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color: #EDE4D8; padding: 20px 30px; text-align: center;">
              <p style="margin: 0; color: #6B5B4F; font-size: 12px;">
                ${t.footer}
              </p>
              <p style="margin: 10px 0 0 0; color: #8B7355; font-size: 11px;">
                <a href="${appUrl}" style="color: #722F37;">messagefutureme.xyz</a>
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
    })

    if (error) {
      console.error('Resend error:', error)
      return { success: false, error: error.message }
    }

    console.log(`Email sent to ${recipientEmail} for capsule ${capsule.id}`)
    return { success: true }

  } catch (err: any) {
    console.error('Error sending email:', err)
    return { success: false, error: err.message }
  }
}
