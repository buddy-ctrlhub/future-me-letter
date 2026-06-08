import { Resend } from 'resend'

function getResend() {
  return new Resend(process.env.RESEND_API_KEY || '')
}

async function sendEmail({ to, subject, html }: { to: string, subject: string, html: string }) {
  try {
    const { data, error } = await getResend().emails.send({
      from: 'Message Future Me <noreply@contact.messagefutureme.xyz>',
      to,
      subject,
      html
    })
    if (error) throw error
    return { success: true, id: data?.id }
  } catch (err: any) {
    console.error('Email error:', err)
    return { success: false, error: err.message }
  }
}

// Magic Link Email
export async function sendMagicLinkEmail(email: string, magicLink: string) {
  return sendEmail({
    to: email,
    subject: 'Dein Login-Link ist bereit',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dein Login-Link</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: #F6F1E8;">
  
  <div style="max-width: 520px; margin: 56px auto; background: #FFFFFF; border-radius: 22px; box-shadow: 0 18px 48px rgba(20, 18, 17, 0.12); overflow: hidden;">
    
    <div style="background: linear-gradient(135deg, #5A1E24 0%, #7A3340 100%); padding: 42px 36px; text-align: center;">
      <div style="display: inline-block; width: 72px; height: 72px; background: rgba(255,255,255,0.12); border-radius: 50%; margin-bottom: 16px; border: 2px solid rgba(255,255,255,0.28);">
        <span style="font-size: 34px; line-height: 72px; color: #F4D9A8;">✦</span>
      </div>
      <h1 style="margin: 0; color: #FFFFFF; font-family: Georgia, 'Times New Roman', serif; font-size: 30px; font-weight: 700;">
        Dein Login-Link
      </h1>
      <p style="margin: 10px 0 0; color: rgba(255,255,255,0.85); font-size: 15px;">
        Bringt dich zurück zu deinen Briefen.
      </p>
    </div>
    
    <div style="background: #FFFFFF; margin: 0; padding: 38px 36px; text-align: center;">
      <h2 style="margin: 0 0 12px; color: #3A2B22; font-family: Georgia, 'Times New Roman', serif; font-size: 24px; font-weight: 700;">
        Bereit zum Zurückkommen
      </h2>
      <p style="margin: 0 0 28px; color: #6B5B4F; font-size: 16px; line-height: 1.55;">
        Nutze diesen Link, um dich anzumelden. Nach Ablauf der Zeit wird er automatisch ungültig.
      </p>
      
      <a href="${magicLink}" style="
        display: inline-block;
        padding: 15px 34px;
        background: linear-gradient(135deg, #5A1E24 0%, #7A3340 100%);
        color: #FFFFFF;
        text-decoration: none;
        border-radius: 12px;
        font-size: 16px;
        font-weight: 700;
        box-shadow: 0 8px 18px rgba(90, 30, 36, 0.28);
      ">
        Zu meinen Briefen
      </a>
      
      <div style="background: #F6F1E8; border-radius: 12px; padding: 16px; margin: 26px 0 0;">
        <p style="margin: 0; color: #5E4B3D; font-size: 14px;">
          Dieser Link ist 15 Minuten gültig.
        </p>
      </div>
      
      <p style="margin: 20px 0 0; color: #8B7355; font-size: 12px; line-height: 1.5;">
        Falls der Button nicht funktioniert, kopiere diesen Link:<br>
        <a href="${magicLink}" style="color: #5A1E24; word-break: break-all; font-size: 12px;">${magicLink}</a>
      </p>
    </div>
    
    <div style="background: #F6F1E8; padding: 18px 24px; text-align: center;">
      <p style="margin: 0; color: #6B5B4F; font-size: 12px;">
        Diese E-Mail wurde dir von Message Future Me gesendet.
      </p>
      <p style="margin: 6px 0 0; color: #8B7355; font-size: 12px;">
        Wenn du diese Anfrage nicht gestellt hast, kannst du sie getrost ignorieren.
      </p>
    </div>
    
  </div>
  
</body>
</html>
    `
  })
}

// Capsule Delivered Email
export async function sendCapsuleDeliveredEmail(email: string, capsuleTitle: string, capsuleId: string, createdAt: string, language: 'de' | 'en' | 'ar' = 'de') {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:8080'
  const capsuleUrl = `${appUrl}/capsule/${capsuleId}`

  const translations = {
    de: {
      subject: 'Deine Zeitkapsel ist angekommen ✨',
      title: 'Dein Brief ist angekommen',
      quote: '"Aus der Vergangenheit, für die Gegenwart."',
      greeting: 'Erinnerst du dich noch?',
      writtenOn: `Am <strong>${createdAt}</strong> hast du dir selbst geschrieben.`,
      canRead: 'Heute ist der Tag, an dem du ihn wieder lesen darfst.',
      moment: '"Nimm dir einen Moment Zeit. Atme durch."',
      button: '📖 Brief lesen',
      infoBox: `Dein Brief &quot;${capsuleTitle}&quot; wartet auf dich.`,
      footer: 'Eine Nachricht von Message Future Me.'
    },
    en: {
      subject: 'Your time capsule has arrived ✨',
      title: 'Your message has arrived',
      quote: '"From the past, for the present."',
      greeting: 'Do you still remember?',
      writtenOn: `On <strong>${createdAt}</strong> you wrote to yourself.`,
      canRead: 'Today is the day you can read it again.',
      moment: '"Take a moment. Breathe."',
      button: '📖 Read message',
      infoBox: `Your letter &quot;${capsuleTitle}&quot; is waiting for you.`,
      footer: 'This email was sent by Message Future Me.'
    },
    ar: {
      subject: 'وصلت كبسولتك الزمنية ✨',
      title: 'وصلت رسالتك',
      quote: '"من الماضي، من أجل الحاضر."',
      greeting: 'هل لا تزال تتذكر؟',
      writtenOn: `في <strong>${createdAt}</strong> كتبت لنفسك.`,
      canRead: 'اليوم هو اليوم الذي يمكنك فيه قراءتها مرة أخرى.',
      moment: '"خذ لحظة. تنفس."',
      button: '📖 اقرأ الرسالة',
      infoBox: `رسالتك &quot;${capsuleTitle}&quot; تنتظرك.`,
      footer: 'تم إرسال هذه الرسالة من Message Future Me.'
    }
  }

  const t = translations[language]

  return sendEmail({
    to: email,
    subject: t.subject,
    html: `
<!DOCTYPE html>
<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t.title}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: #FDF8F3; direction: ${language === 'ar' ? 'rtl' : 'ltr'};">
  
  <div style="max-width: 520px; margin: 60px auto; background: #EDE4D8; border-radius: 24px; box-shadow: 0 20px 60px rgba(114, 47, 55, 0.15); overflow: hidden;">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #722F37 0%, #8B3A44 50%, #9B4B54 100%); padding: 48px 40px; text-align: center;">
      <div style="display: inline-block; width: 80px; height: 80px; background: rgba(255,255,255,0.15); border-radius: 50%; margin-bottom: 20px; border: 3px solid rgba(255,255,255,0.3);">
        <span style="font-size: 40px; line-height: 80px;">📜</span>
      </div>
      <h1 style="margin: 0; color: #FFFFFF; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; font-weight: 700;">
        ${t.title}
      </h1>
      <p style="margin: 12px 0 0; color: rgba(255,255,255,0.85); font-size: 15px; font-style: italic;">
        ${t.quote}
      </p>
    </div>
    
    <!-- Content -->
    <div style="background: #FDF8F3; margin: 0; padding: 48px 40px; text-align: center;">
      <h2 style="margin: 0 0 24px; color: #6B5B4F; font-family: Georgia, 'Times New Roman', serif; font-size: 24px; font-weight: 700;">
        ${t.greeting}
      </h2>
      
      <p style="margin: 0 0 16px; color: #6B5B4F; font-size: 16px; line-height: 1.6;">
        ${t.writtenOn}
      </p>
      
      <p style="margin: 0 0 32px; color: #6B5B4F; font-size: 16px; line-height: 1.6;">
        ${t.canRead}
      </p>
      
      <p style="margin: 0 0 32px; color: #6B5B4F; font-size: 18px; line-height: 1.6; font-style: italic;">
        ${t.moment}
      </p>
      
      <!-- CTA Button -->
      <a href="${capsuleUrl}" style="
        display: inline-block;
        padding: 18px 48px;
        background: linear-gradient(135deg, #722F37 0%, #8B3A44 100%);
        color: #FFFFFF;
        text-decoration: none;
        border-radius: 14px;
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 18px;
        font-weight: 700;
        box-shadow: 0 8px 24px rgba(114, 47, 55, 0.35);
      ">
        ${t.button}
      </a>
      
      <!-- Info Box -->
      <div style="background: #EDE4D8; border-radius: 12px; padding: 20px; margin: 32px 0;">
        <p style="margin: 0; color: #6B5B4F; font-size: 14px;">
          ${t.infoBox}
        </p>
      </div>
    </div>
    
    <!-- Footer -->
    <div style="background: #D4C4B0; padding: 24px 40px; text-align: center;">
      <p style="margin: 0; color: #6B5B4F; font-size: 13px;">
        ${t.footer}
      </p>
    </div>
    
  </div>
  
</body>
</html>
    `
  })
}

// Capsule Sealed Email
export async function sendCapsuleSealedEmail(email: string, capsuleTitle: string, deliveryDate: string) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:8080'
  const dashboardUrl = `${appUrl}/dashboard`
  
  return sendEmail({
    to: email,
    subject: 'Dein Brief wurde der Zeit übergeben',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dein Brief wurde versiegelt</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: #FDF8F3;">
  
  <div style="max-width: 520px; margin: 60px auto; background: #EDE4D8; border-radius: 24px; box-shadow: 0 20px 60px rgba(114, 47, 55, 0.15); overflow: hidden;">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #722F37 0%, #8B3A44 50%, #9B4B54 100%); padding: 48px 40px; text-align: center;">
      <div style="display: inline-block; width: 80px; height: 80px; background: rgba(255,255,255,0.15); border-radius: 50%; margin-bottom: 20px; border: 3px solid rgba(255,255,255,0.3);">
        <span style="font-size: 40px; line-height: 80px;">📮</span>
      </div>
      <h1 style="margin: 0; color: #FFFFFF; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; font-weight: 700;">
        Es ist vollbracht.
      </h1>
      <p style="margin: 12px 0 0; color: rgba(255,255,255,0.85); font-size: 15px; font-style: italic;">
        "Ein Versprechen an dein zukünftiges Ich."
      </p>
    </div>
    
    <!-- Content -->
    <div style="background: #FDF8F3; margin: 0; padding: 48px 40px; text-align: center;">
      <p style="margin: 0 0 24px; color: #6B5B4F; font-size: 18px; line-height: 1.6;">
        Dein Brief mit dem Titel<br><strong style="font-family: Georgia, 'Times New Roman', serif; font-size: 22px;">"${capsuleTitle}"</strong><br>wurde sicher versiegelt.
      </p>
      
      <!-- Delivery Date Box -->
      <div style="background: #EDE4D8; border-radius: 12px; padding: 24px; margin: 32px 0; border: 2px dashed #722F37;">
        <p style="margin: 0 0 8px; color: #6B5B4F; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
          Zustellung geplant am
        </p>
        <p style="margin: 0; color: #722F37; font-family: Georgia, 'Times New Roman', serif; font-size: 24px; font-weight: 700;">
          ${deliveryDate}
        </p>
      </div>
      
      <p style="margin: 0 0 24px; color: #6B5B4F; font-size: 15px; line-height: 1.6;">
        Du kannst diesen Brief in deinem Dashboard sehen,<br>aber sein Inhalt bleibt ab jetzt verborgen.
      </p>
      
      <!-- CTA Button -->
      <a href="${dashboardUrl}" style="
        display: inline-block;
        padding: 18px 48px;
        background: linear-gradient(135deg, #722F37 0%, #8B3A44 100%);
        color: #FFFFFF;
        text-decoration: none;
        border-radius: 14px;
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 18px;
        font-weight: 700;
        box-shadow: 0 8px 24px rgba(114, 47, 55, 0.35);
      ">
        📋 Zum Dashboard
      </a>
    </div>
    
    <!-- Footer -->
    <div style="background: #D4C4B0; padding: 24px 40px; text-align: center;">
      <p style="margin: 0; color: #6B5B4F; font-size: 13px;">
        Diese E-Mail wurde dir von Message Future Me gesendet.
      </p>
    </div>
    
  </div>
  
</body>
</html>
    `
  })
}

// Capsule Reminder Email
export async function sendCapsuleReminderEmail(email: string, capsuleTitle: string, daysUntil: number, isUrgent: boolean) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:8080'
  const dashboardUrl = `${appUrl}/dashboard`
  
  const subject7Days = 'Ein kurzer Gruß aus deinem Brief...'
  const subject1Day = 'Morgen ist der Tag...'
  const subject = isUrgent ? subject1Day : subject7Days
  
  return sendEmail({
    to: email,
    subject,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Brief-Erinnerung</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: #FDF8F3;">
  
  <div style="max-width: 520px; margin: 60px auto; background: #EDE4D8; border-radius: 24px; box-shadow: 0 20px 60px rgba(114, 47, 55, 0.15); overflow: hidden;">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, ${isUrgent ? '#9B4B54' : '#722F37'} 0%, ${isUrgent ? '#B85C67' : '#8B3A44'} 50%, ${isUrgent ? '#C86D78' : '#9B4B54'} 100%); padding: 48px 40px; text-align: center;">
      <div style="display: inline-block; width: 80px; height: 80px; background: rgba(255,255,255,0.15); border-radius: 50%; margin-bottom: 20px; border: 3px solid rgba(255,255,255,0.3);">
        <span style="font-size: 40px; line-height: 80px;">⏳</span>
      </div>
      <h1 style="margin: 0; color: #FFFFFF; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; font-weight: 700;">
        Die Zeit vergeht, aber dein Brief bleibt.
      </h1>
      <p style="margin: 12px 0 0; color: rgba(255,255,255,0.85); font-size: 15px; font-style: italic;">
        "Ein Echo aus der Vergangenheit."
      </p>
    </div>
    
    <!-- Content -->
    <div style="background: #FDF8F3; margin: 0; padding: 48px 40px; text-align: center;">
      <p style="margin: 0 0 16px; color: #6B5B4F; font-size: 16px; line-height: 1.6;">
        Dein vergangenes Ich hat schon damals an dich gedacht.
      </p>
      
      <!-- Status Box -->
      <div style="background: #EDE4D8; border-radius: 12px; padding: 20px; margin: 24px 0; border-left: 4px solid #722F37;">
        <p style="margin: 0 0 8px; color: #6B5B4F; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
          Status
        </p>
        <p style="margin: 0; color: #722F37; font-family: Georgia, 'Times New Roman', serif; font-size: 18px; font-weight: 700;">
          Versiegelt & Geschützt
        </p>
      </div>
      
      <!-- Days Until Box -->
      <div style="background: linear-gradient(135deg, #722F37 0%, #8B3A44 100%); border-radius: 12px; padding: 24px; margin: 24px 0;">
        <p style="margin: 0 0 8px; color: rgba(255,255,255,0.85); font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
          Noch zu warten
        </p>
        <p style="margin: 0; color: #FFFFFF; font-family: Georgia, 'Times New Roman', serif; font-size: 36px; font-weight: 700;">
          ${daysUntil} ${daysUntil === 1 ? 'Tag' : 'Tage'}
        </p>
      </div>
      
      <p style="margin: 0 0 24px; color: #6B5B4F; font-size: 16px; line-height: 1.6;">
        "<strong>${capsuleTitle}</strong>"
      </p>
      
      <!-- CTA Button -->
      <a href="${dashboardUrl}" style="
        display: inline-block;
        padding: 18px 48px;
        background: linear-gradient(135deg, #722F37 0%, #8B3A44 100%);
        color: #FFFFFF;
        text-decoration: none;
        border-radius: 14px;
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 18px;
        font-weight: 700;
        box-shadow: 0 8px 24px rgba(114, 47, 55, 0.35);
      ">
        📋 Zum Dashboard
      </a>
      
      <!-- PS -->
      <div style="background: #EDE4D8; border-radius: 12px; padding: 16px; margin: 32px 0 0;">
        <p style="margin: 0; color: #6B5B4F; font-size: 13px;">
          💡 <strong>PS:</strong> Falls sich deine E-Mail-Adresse bald ändert, denke daran, sie in deinen Account-Einstellungen zu aktualisieren.
        </p>
      </div>
    </div>
    
    <!-- Footer -->
    <div style="background: #D4C4B0; padding: 24px 40px; text-align: center;">
      <p style="margin: 0; color: #6B5B4F; font-size: 13px;">
        Diese E-Mail wurde dir von Message Future Me gesendet.
      </p>
    </div>
    
  </div>
  
</body>
</html>
    `
  })
}

// Capsule Deleted Email
export async function sendCapsuleDeletedEmail(email: string, capsuleTitle: string) {
  return sendEmail({
    to: email,
    subject: 'Ein Brief wurde verbrannt',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Brief gelöscht</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: #FDF8F3;">
  
  <div style="max-width: 520px; margin: 60px auto; background: #EDE4D8; border-radius: 24px; box-shadow: 0 20px 60px rgba(114, 47, 55, 0.15); overflow: hidden;">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #4A4A4A 0%, #5A5A5A 50%, #6A6A6A 100%); padding: 48px 40px; text-align: center;">
      <div style="display: inline-block; width: 80px; height: 80px; background: rgba(255,255,255,0.1); border-radius: 50%; margin-bottom: 20px; border: 3px solid rgba(255,255,255,0.2);">
        <span style="font-size: 40px; line-height: 80px;">🔥</span>
      </div>
      <h1 style="margin: 0; color: #FFFFFF; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; font-weight: 700;">
        Ein Brief wurde verbrannt
      </h1>
      <p style="margin: 12px 0 0; color: rgba(255,255,255,0.7); font-size: 15px; font-style: italic;">
        "Was einmal der Zeit übergeben wurde, kehrt nie zurück."
      </p>
    </div>
    
    <!-- Content -->
    <div style="background: #FDF8F3; margin: 0; padding: 48px 40px; text-align: center;">
      <p style="margin: 0 0 24px; color: #6B5B4F; font-size: 16px; line-height: 1.6;">
        Wie gewünscht wurde dein Brief<br><strong style="font-family: Georgia, 'Times New Roman', serif; font-size: 20px; color: #722F37;">"${capsuleTitle}"</strong><br>unwiederbringlich gelöscht.
      </p>
      
      <!-- Warning Box -->
      <div style="background: #E8E0D8; border-radius: 12px; padding: 24px; margin: 32px 0; border: 1px solid #D4C4B0;">
        <p style="margin: 0; color: #6B5B4F; font-size: 15px; line-height: 1.6;">
          Es gibt keine Kopien, keine Backups, kein Zurück mehr.
        </p>
      </div>
      
      <p style="margin: 0; color: #8B7355; font-size: 18px; line-height: 1.6; font-style: italic;">
        "Die Tinte ist verblasst."
      </p>
      
      <p style="margin: 32px 0 0; color: #8B7355; font-size: 14px; line-height: 1.6;">
        Falls du einen neuen Brief schreiben möchtest, kannst du das jederzeit in deinem Dashboard tun.
      </p>
    </div>
    
    <!-- Footer -->
    <div style="background: #D4C4B0; padding: 24px 40px; text-align: center;">
      <p style="margin: 0; color: #6B5B4F; font-size: 13px;">
        Diese E-Mail wurde dir von Message Future Me gesendet.
      </p>
    </div>
    
  </div>
  
</body>
</html>
    `
  })
}

// Password Reset Email
export async function sendPasswordResetEmail(email: string, resetLink: string) {
  return sendEmail({
    to: email,
    subject: 'Passwort zurücksetzen - Message Future Me',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Passwort zurücksetzen</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: #F6F1E8;">
  
  <div style="max-width: 520px; margin: 56px auto; background: #FFFFFF; border-radius: 22px; box-shadow: 0 18px 48px rgba(20, 18, 17, 0.12); overflow: hidden;">
    
    <div style="background: linear-gradient(135deg, #5A1E24 0%, #7A3340 100%); padding: 42px 36px; text-align: center;">
      <div style="display: inline-block; width: 70px; height: 70px; background: rgba(255,255,255,0.12); border-radius: 50%; margin-bottom: 14px; border: 2px solid rgba(255,255,255,0.28);">
        <span style="font-size: 32px; line-height: 70px; color: #F4D9A8;">✦</span>
      </div>
      <h1 style="margin: 0; color: #FFFFFF; font-size: 28px; font-weight: 700;">
        Neuer Zugangsschlüssel
      </h1>
    </div>
    
    <div style="padding: 36px 36px; text-align: center;">
      <p style="margin: 0 0 22px; color: #6B5B4F; font-size: 16px; line-height: 1.6;">
        Setze jetzt ein neues Passwort, damit nur du auf deine Briefe zugreifen kannst.
      </p>
      
      <a href="${resetLink}" style="
        display: inline-block;
        padding: 15px 34px;
        background: linear-gradient(135deg, #5A1E24 0%, #7A3340 100%);
        color: #FFFFFF;
        text-decoration: none;
        border-radius: 12px;
        font-size: 16px;
        font-weight: 700;
        box-shadow: 0 8px 18px rgba(90, 30, 36, 0.28);
      ">
        Passwort aktualisieren
      </a>
      
      <div style="background: #F6F1E8; border-radius: 12px; padding: 14px; margin: 24px 0;">
        <p style="margin: 0; color: #6B5B4F; font-size: 14px;">
          Dieser Link ist 1 Stunde gültig.
        </p>
      </div>
      
      <p style="margin: 18px 0 0; color: #8B7355; font-size: 13px;">
        Wenn du diese Anfrage nicht gestellt hast, kannst du diese E-Mail ignorieren.
      </p>
    </div>
    
  </div>
  
</body>
</html>
    `
  })
}
