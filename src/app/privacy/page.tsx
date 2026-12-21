/* Dflr | Message Future Me | 2026. */
/* Dieses Werk ist ein persönliches Vermächtnis. */

'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useI18n, Locale } from '@/lib/i18n'
import { BrandLogo } from '@/components/BrandLogo'

const privacyCopy: Record<Locale, {
  title: string
  subtitle: string
  sections: Array<{ title: string; body: string; list?: Array<{ label: string; text: string }>; note?: string }>
  protected: string
  back: string
}> = {
  de: {
    title: 'Der Kodex der Verschwiegenheit',
    subtitle: 'Unser heiliges Versprechen',
    protected: 'Geschützt durch die Zeit.',
    back: 'Zurück zur Startseite',
    sections: [
      { title: 'Deine Worte gehören dir.', body: 'Gestern, heute und in zehn Jahren. In einer Welt, die alles scannt, verkauft und auswertet, ist Message Future Me dein privates Exil.' },
      { title: 'Das Auge, das nicht sieht', body: 'Wir lesen deine Zeitkapseln nicht. Kein Algorithmus analysiert deine Träume, und keine KI lernt aus deinen Geheimnissen.' },
      {
        title: 'Keine Spuren im digitalen Staub',
        body: '',
        list: [
          { label: 'Keine Werbung', text: 'Wir verkaufen keine Aufmerksamkeit.' },
          { label: 'Keine Tracker', text: 'Wir folgen dir nicht durch das Netz.' },
          { label: 'Kein Verkauf', text: 'Deine Daten sind kein Handelsgut. Sie sind ein Vermächtnis.' },
        ],
      },
      { title: 'Das Recht auf Vergessen', body: 'Du hältst den Schlüssel. Wenn du eine Zeitkapsel löschst, wird sie nicht nur verborgen, sondern entfernt.', note: 'Weg bedeutet weg.' },
      { title: 'Die Wächter der Technik', body: 'Wir nutzen moderne Schutzmechanismen, damit nur dein zukünftiges Ich den Moment wieder öffnen kann. Die Technik ist unser Schloss, aber dein Vertrauen ist unser Siegel.' },
      { title: 'Der rechtliche Schleier', body: 'Auch Poesie muss sich an Gesetze halten. Wir verarbeiten deine Daten nur, um dir den Dienst bereitzustellen (Art. 6 Abs. 1 lit. b DSGVO). Die Website wird bei Vercel gehostet, Datenbank und Anmeldung laufen über Supabase (EU), und Zustell-E-Mails versendet Resend. Im Browser setzen wir technisch notwendige Cookies für die Anmeldung (Supabase) und localStorage für deine Spracheinstellung – keine Tracker, keine Analytics. Du hast das Recht auf Auskunft, Berichtigung, Löschung und Datenübertragbarkeit – schreib uns einfach.' },
    ],
  },
  en: {
    title: 'The code of silence',
    subtitle: 'Our quiet promise',
    protected: 'Protected by time.',
    back: 'Back to home',
    sections: [
      { title: 'Your words belong to you.', body: 'Yesterday, today, and ten years from now. In a world that scans, sells, and measures everything, Message Future Me is your private exile.' },
      { title: 'The eye that does not look', body: 'We do not read your time capsules. No algorithm analyzes your dreams, and no AI learns from your secrets.' },
      {
        title: 'No trails in digital dust',
        body: '',
        list: [
          { label: 'No ads', text: 'We do not sell your attention.' },
          { label: 'No trackers', text: 'We do not follow you across the web.' },
          { label: 'No selling', text: 'Your data is not merchandise. It is a legacy.' },
        ],
      },
      { title: 'The right to forget', body: 'You hold the key. When you delete a time capsule, it is not merely hidden, it is removed.', note: 'Gone means gone.' },
      { title: 'The technical guardians', body: 'We use modern protection so only your future self can reopen the moment. Technology is our lock, but your trust is our seal.' },
      { title: 'The legal veil', body: 'Even poetry must follow the law. We process your data only to provide this service (Art. 6 para. 1 lit. b GDPR). The website is hosted on Vercel, database and sign-in run on Supabase (EU), and delivery emails are sent via Resend. In your browser we use technically necessary sign-in cookies (Supabase) and localStorage for your language preference – no trackers, no analytics. You have the right to access, rectification, deletion and data portability – just write us.' },
    ],
  },
  ar: {
    title: 'ميثاق الكتمان',
    subtitle: 'وعدنا الهادئ',
    protected: 'محمي بالزمن.',
    back: 'رجوع إلى البداية',
    sections: [
      { title: 'كلماتك ملكك.', body: 'أمس واليوم وبعد عشر سنوات. في عالم يفحص ويبيع ويقيس كل شيء، Message Future Me هو مكانك الخاص.' },
      { title: 'العين التي لا تنظر', body: 'نحن لا نقرأ كبسولاتك الزمنية. لا خوارزمية تحلل أحلامك، ولا ذكاء اصطناعي يتعلم من أسرارك.' },
      {
        title: 'لا آثار في الغبار الرقمي',
        body: '',
        list: [
          { label: 'لا إعلانات', text: 'لا نبيع انتباهك.' },
          { label: 'لا تتبع', text: 'لا نتبعك عبر الويب.' },
          { label: 'لا بيع', text: 'بياناتك ليست سلعة. إنها إرث.' },
        ],
      },
      { title: 'حق النسيان', body: 'أنت تحمل المفتاح. عندما تحذف كبسولة زمنية، لا نخفيها فقط، بل نزيلها.', note: 'الذهاب يعني الذهاب.' },
      { title: 'حراس التقنية', body: 'نستخدم حماية حديثة حتى تتمكن نسختك المستقبلية فقط من فتح اللحظة. التقنية هي القفل، وثقتك هي الختم.' },
      { title: 'الحجاب القانوني', body: 'حتى الشعر يجب أن يتبع القانون. نعالج بياناتك فقط لتقديم هذه الخدمة (المادة 6 الفقرة 1 lit. b من اللائحة العامة لحماية البيانات). يُستضاف الموقع على Vercel، وتعمل قاعدة البيانات وتسجيل الدخول عبر Supabase (الاتحاد الأوروبي)، وتُرسل رسائل التسليم عبر Resend. في متصفحك نستخدم ملفات تعريف ارتباط ضرورية تقنياً لتسجيل الدخول (Supabase) والتخزين المحلي لتفضيل اللغة – لا أدوات تتبع ولا تحليلات. لديك الحق في الوصول والتصحيح والحذف وإمكانية نقل البيانات – فقط اكتب لنا.' },
    ],
  },
}

export default function PrivacyPage() {
  const sectionsRef = useRef<HTMLElement[]>([])
  const { locale, t } = useI18n()
  const copy = privacyCopy[locale]

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    )

    sectionsRef.current.forEach((section) => {
      if (section) observer.observe(section)
    })

    return () => observer.disconnect()
  }, [])

  const addToRefs = (el: HTMLElement | null) => {
    if (el && !sectionsRef.current.includes(el)) {
      sectionsRef.current.push(el)
    }
  }

  return (
    <div className="min-h-screen bg-[#1a1914] text-[#f5f0e6]">
      {/* Header */}
      <header className="py-12 text-center">
        <div className="mb-8">
          <motion.svg 
            className="mx-auto" 
            width="56" height="56" viewBox="0 0 48 48" fill="none"
            animate={{ filter: ['drop-shadow(0 0 6px rgba(212,165,116,0.4))', 'drop-shadow(0 0 16px rgba(212,165,116,0.7))', 'drop-shadow(0 0 6px rgba(212,165,116,0.4))'] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Outer flame */}
            <motion.path
              d="M24 4C24 4 18 14 18 20C18 23.3 20.7 26 24 26C27.3 26 30 23.3 30 20C30 14 24 4 24 4Z"
              fill="#f59e0b"
              animate={{ scaleY: [1, 1.12, 0.95, 1.08, 1], scaleX: [1, 0.92, 1.05, 0.95, 1] }}
              transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }}
            />
            {/* Inner flame */}
            <motion.path
              d="M24 10C24 10 21 16 21 19C21 20.7 22.3 22 24 22C25.7 22 27 20.7 27 19C27 16 24 10 24 10Z"
              fill="#fde68a"
              animate={{ scaleY: [1, 1.15, 0.95, 1], scaleX: [1, 0.9, 1.05, 1] }}
              transition={{ duration: 0.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            {/* Candle body */}
            <rect x="21" y="26" width="6" height="16" rx="2" fill="url(#candleGrad)" />
            {/* Wax drip */}
            <path d="M21 28C21 28 19 30 19 32C19 34 21 35 21 33V28Z" fill="#d4a574" opacity="0.8" />
            {/* Holder */}
            <rect x="17" y="42" width="14" height="4" rx="2" fill="#8a6a40" />
            <rect x="15" y="44" width="18" height="2" rx="1" fill="#6b4e28" />
            <defs>
              <linearGradient id="candleGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e8cca0" />
                <stop offset="100%" stopColor="#d4a574" />
              </linearGradient>
            </defs>
          </motion.svg>
        </div>
        
        <h1 className="font-serif text-3xl font-bold mb-4">
          {copy.title}
        </h1>
        <p className="text-[#f5f0e6]/70 max-w-xl mx-auto px-4">
          {copy.subtitle}
        </p>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-6 pb-24">
        {copy.sections.map((section) => (
          <section key={section.title} ref={addToRefs} className="fade-in-section mb-16">
            <h2 className="font-serif text-2xl font-semibold mb-6 text-[#f5f0e6]">{section.title}</h2>
            {section.body && <p className="text-[#f5f0e6]/80 leading-relaxed mb-4">{section.body}</p>}
            {section.list && (
              <ul className="text-[#f5f0e6]/80 leading-relaxed space-y-3">
                {section.list.map((item) => (
                  <li key={item.label} className="flex items-start gap-3">
                    <span className="text-[#722f37] mt-1">×</span>
                    <span><strong>{item.label}:</strong> {item.text}</span>
                  </li>
                ))}
              </ul>
            )}
            {section.note && <p className="text-[#f5f0e6]/60 italic">{section.note}</p>}
          </section>
        ))}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#f5f0e6]/10 bg-brand-ink px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-5 sm:flex-row">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-6 text-sm font-medium text-[#f5f0e6]/60">
            <Link href="/" className="hover:text-[#f5f0e6] transition-colors">{t('back')}</Link>
            <Link href="/faq" className="hover:text-[#f5f0e6] transition-colors">{t('navFaq')}</Link>
            <Link href="/impressum" className="hover:text-[#f5f0e6] transition-colors">{t('privacyFooterImpressum')}</Link>
            <Link href="/dashboard" className="hover:text-[#f5f0e6] transition-colors">{t('dashboard')}</Link>
          </div>
          <p className="text-sm text-[#f5f0e6]/40">{t('homeFooter')}</p>
        </div>
      </footer>
    </div>
  )
}
