import { Resend } from 'resend'

function getResend() {
  return new Resend(process.env.RESEND_API_KEY || '')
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

export async function sendCapsuleEmail({
  capsule,
  recipientEmail,
  language = 'de'
}: SendCapsuleEmailParams): Promise<{ success: boolean; error?: string }> {
  // Strip HTML for plain text
  const plainContent = capsule.content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')

  const translations = {
    de: {
      subject: capsule.title ? `Deine Nachricht: ${capsule.title}` : 'Eine Nachricht von deinem vergangenen Ich',
      preview: 'Ein Brief von deinem früheren Ich ist angekommen.',
      headline: 'Dein Brief ist angekommen',
      intro: 'Vor einiger Zeit hast du dir selbst geschrieben. Heute ist der Tag, an dem du den Brief lesen darfst.',
      fromPast: 'Das schreibt dein vergangenes Ich:',
      footer: 'Diese E-Mail wurde dir von Message Future Me geschickt.',
      openButton: 'Brief lesen'
    },
    en: {
      subject: capsule.title ? `Your message: ${capsule.title}` : 'A message from your past self',
      preview: 'A time capsule has been opened for you!',
      headline: 'Your message has arrived',
      intro: 'Some time ago you wrote a message to yourself. Today is the day you can read it.',
      fromPast: 'Your past self writes:',
      footer: 'This email was sent by Message Future Me.',
      openButton: 'Read message'
    },
    ar: {
      subject: capsule.title ? `رسالتك: ${capsule.title}` : 'رسالة من نفسك السابقة',
      preview: 'وصلت رسالة من نفسك السابقة.',
      headline: 'وصلت رسالتك',
      intro: 'قبل فترة كتبت رسالة لنفسك. اليوم تستطيع قراءتها.',
      fromPast: 'هذا ما كتبته نفسك السابقة:',
      footer: 'تم إرسال هذه الرسالة من Message Future Me.',
      openButton: 'اقرأ الرسالة'
    }
  }

  const t = translations[language]

  try {
    const { data, error } = await getResend().emails.send({
      from: 'Message Future Me <noreply@contact.messagefutureme.xyz>',
      to: recipientEmail,
      subject: t.subject,
      html: `
<!DOCTYPE html>
<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t.subject}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Georgia, 'Times New Roman', serif; background-color: #FDF8F3; direction: ${language === 'ar' ? 'rtl' : 'ltr'};">
  
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #FDF8F3; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFBF7; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #722F37 0%, #8B3A44 100%); padding: 40px 30px; text-align: center;">
              <h1 style="margin: 0; color: #FFFFFF; font-size: 28px; font-weight: bold;">
                Message Future Me
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              
              <!-- Headline -->
              <h2 style="margin: 0 0 20px 0; color: #4A3428; font-size: 24px; text-align: center; font-family: Georgia, serif;">
                ${t.headline}
              </h2>
              
              <!-- Gold Line -->
              <div style="width: 60px; height: 3px; background-color: #D4A574; margin: 0 auto 30px; border-radius: 2px;"></div>
              
              <!-- Intro -->
              <p style="margin: 0 0 30px 0; color: #6B5B4F; font-size: 16px; line-height: 1.6; text-align: center;">
                ${t.intro}
              </p>
              
              <!-- Letter Card -->
              <div style="background-color: #FFFDF9; border: 1px solid #EDE4D8; border-radius: 12px; padding: 30px; margin: 0 0 30px 0;">
                
                ${capsule.title ? `
                <h3 style="margin: 0 0 20px 0; color: #4A3428; font-size: 20px; font-family: Georgia, serif;">
                  ${capsule.title}
                </h3>
                ` : ''}
                
                <p style="margin: 0; color: #4A3428; font-size: 16px; line-height: 1.8; font-family: Georgia, serif; white-space: pre-wrap;">
                  ${plainContent}
                </p>
                
              </div>
              
              <!-- Footer Note -->
              <p style="margin: 0; color: #8B7355; font-size: 14px; text-align: center; font-style: italic;">
                „Ein Brief aus der Vergangenheit, geschrieben von dir, für dich."
              </p>
              
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #EDE4D8; padding: 20px 30px; text-align: center;">
              <p style="margin: 0; color: #6B5B4F; font-size: 12px;">
                ${t.footer}
              </p>
              <p style="margin: 10px 0 0 0; color: #8B7355; font-size: 11px;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://messagefuture.me'}" style="color: #722F37;">MessageFuture.Me</a>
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
