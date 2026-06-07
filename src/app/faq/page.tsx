'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft, ChevronDown, Feather } from 'lucide-react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

const faqs = [
  { question: 'Wie funktioniert das?', answer: 'Du schreibst einen Brief an dein zukünftiges Ich, wählst ein Datum in der Zukunft und wir liefern dir diesen Brief per Email an genau diesem Tag. So einfach ist das!' },
  { question: 'Ist es wirklich kostenlos?', answer: 'Ja! 100% kostenlos für immer. Keine versteckten Kosten, keine Premium-Version, keine Werbung.' },
  { question: 'Brauche ich einen Account?', answer: 'Nein, nicht im klassischen Sinne. Du gibst einfach deine Email ein und bekommst einen Magic Link. Damit kannst du deine Briefe später wiederfinden.' },
  { question: 'Was passiert wenn ich den Magic Link verliere?', answer: 'Wenn du deinen Magic Link verlierst, kannst du einfach erneut einen Link anfordern. Die Briefe werden trotzdem zugestellt, da sie an deine Email-Adresse geschickt werden.' },
  { question: 'Kann ich meine Briefe bearbeiten?', answer: 'Du kannst deine Briefe nur innerhalb von 24 Stunden nach dem Erstellen bearbeiten. Danach werden sie versiegelt und können nicht mehr geändert werden.' },
  { question: 'Kann ich meine Briefe löschen?', answer: 'Ja, du kannst deine Briefe jederzeit löschen, solange sie noch nicht zugestellt wurden.' },
  { question: 'Was passiert wenn meine Email nicht zustellbar ist?', answer: 'Wir versuchen die Zustellung mehrmals. Sollte es immer noch nicht klappen, bekommst du eine Benachrichtigung im Dashboard.' },
  { question: 'Sind meine Briefe privat?', answer: 'Ja, absolut. Deine Briefe sind nur für dich bestimmt, Ende-zu-Ende verschlüsselt und für niemanden sonst einsehbar.' },
]

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="min-h-screen" style={{ background: '#FDF8F3' }}>
      <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: 'rgba(255, 251, 247, 0.9)', borderColor: '#EDE4D8' }}>
        <div className="max-w-3xl mx-auto px-6 py-4">
          <Link href="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-70" style={{ color: '#6B5B4F' }}>
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Zurück zur Startseite</span>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-16">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 bg-gradient-to-br from-primary to-primary-light">
            <Feather className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold mb-4" style={{ color: '#4A3428', fontFamily: 'Georgia, serif' }}>Häufig gestellte Fragen</h1>
          <p className="text-lg" style={{ color: '#6B5B4F' }}>Alles, was du über Message Future Me wissen musst</p>
        </motion.div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
              className="rounded-2xl border overflow-hidden" style={{ background: '#FFFBF7', borderColor: openIndex === index ? '#722F37' : '#EDE4D8' }}>
              <button onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full px-6 py-5 flex items-center justify-between text-left">
                <span className="font-semibold text-lg pr-4" style={{ color: '#4A3428' }}>{faq.question}</span>
                <ChevronDown className={`w-5 h-5 flex-shrink-0 transition-transform ${openIndex === index ? 'rotate-180' : ''}`} style={{ color: '#722F37' }} />
              </button>
              {openIndex === index && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-6 pb-5">
                  <p className="text-base leading-relaxed" style={{ color: '#6B5B4F' }}>{faq.answer}</p>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="mt-16 text-center p-8 rounded-2xl border" style={{ background: 'linear-gradient(135deg, rgba(114, 47, 55, 0.05) 0%, rgba(139, 58, 68, 0.05) 100%)', borderColor: 'rgba(114, 47, 55, 0.2)' }}>
          <h2 className="text-xl font-bold mb-2" style={{ color: '#4A3428' }}>Noch Fragen?</h2>
          <p className="mb-4" style={{ color: '#6B5B4F' }}>Wir sind hier um zu helfen. Schreib uns eine Nachricht.</p>
          <a href="mailto:hello@messagefuture.me" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-white transition-all hover:scale-[1.02] bg-gradient-to-br from-primary to-primary-light">Kontakt</a>
        </motion.div>
      </main>

      <footer className="border-t border-parchment-dark bg-[#EDE4D8] px-6 py-12">
        <div className="max-w-3xl mx-auto flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <Feather className="w-5 h-5 text-primary" />
            <span className="font-semibold text-ink">Message Future Me</span>
          </div>
          <div className="flex items-center gap-6 text-sm font-medium text-ink-light">
            <Link href="/" className="hover:text-primary transition-colors">Startseite</Link>
            <Link href="/privacy" className="hover:text-primary transition-colors">Datenschutz</Link>
            <Link href="/impressum" className="hover:text-primary transition-colors">Impressum</Link>
            <Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
          </div>
          <LanguageSwitcher />
        </div>
      </footer>
    </div>
  )
}
