'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck, Mail, MapPin, FileText } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'

export default function ImpressumPage() {
  return (
    <div className="min-h-screen overflow-hidden" style={{ background: '#FDF8F3' }}>
      {/* Decorative */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_14%,rgba(114,47,55,.13),transparent_30%),radial-gradient(circle_at_85%_12%,rgba(46,81,96,.13),transparent_26%),linear-gradient(135deg,#fffaf4_0%,#f3eadf_52%,#e8dccd_100%)]" />
        <motion.div
          className="absolute -top-24 -right-24 h-96 w-96 rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, #722F37 0%, transparent 70%)', filter: 'blur(80px)' }}
          animate={{ y: [0, -30, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: 'rgba(255, 251, 247, 0.9)', borderColor: '#EDE4D8' }}>
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-70" style={{ color: '#6B5B4F' }}>
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Zurück</span>
          </Link>
          <BrandLogo size="sm" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          {/* Hero */}
          <div className="text-center mb-16">
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6" style={{ background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)' }}>
              <FileText className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-5xl font-bold" style={{ color: '#4A3428', fontFamily: 'Cormorant Garamond, serif' }}>
              Der Ort, an dem die Verantwortung wohnt
            </h1>
            <div className="mx-auto mt-4 h-px w-16 rounded-full" style={{ background: 'linear-gradient(90deg, #D4A574, transparent)' }} />
            <p className="mt-4 text-lg" style={{ color: '#6B5B4F' }}>
              Was im Verborgenen bleibt, ist nicht verantwortungslos.
              Hier steht, wer hinter diesen Zeilen steht.
            </p>
          </div>

          {/* Karte */}
          <div className="rounded-[28px] p-8 sm:p-10 mb-8" style={{ background: '#FFFBF7', border: '1px solid #EDE4D8', boxShadow: '0 8px 32px rgba(114, 47, 55, 0.08)' }}>
            
            <div className="flex items-start gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: '#722F37' }}>
                <MapPin className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: '#4A3428', fontFamily: 'Cormorant Garamond, serif' }}>Das Siegel der Herkunft</h2>
                <p className="mt-2 leading-relaxed" style={{ color: '#6B5B4F' }}>
                  Message Future Me wird betrieben von:
                </p>
                <div className="mt-3 p-4 rounded-xl" style={{ background: '#F6F1E8' }}>
<p className="font-semibold" style={{ color: '#4A3428' }}>Alaa Alali</p>
          <p style={{ color: '#6B5B4F' }}>Anschrift auf Anfrage</p>
          <p style={{ color: '#6B5B4F' }}>Deutschland</p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: '#722F37' }}>
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: '#4A3428', fontFamily: 'Cormorant Garamond, serif' }}>Der Draht zur Welt</h2>
                <p className="mt-2 leading-relaxed" style={{ color: '#6B5B4F' }}>
                  Wenn die digitalen Wellen dich zu uns führen mögen:
                </p>
                <a href="mailto:hello@messagefuture.me" className="inline-block mt-2 font-semibold underline decoration-1 underline-offset-4 transition-colors hover:opacity-70" style={{ color: '#722F37' }}>
                  hello@messagefuture.me
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: '#722F37' }}>
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: '#4A3428', fontFamily: 'Cormorant Garamond, serif' }}>Das Credo</h2>
                <p className="mt-2 leading-relaxed" style={{ color: '#6B5B4F' }}>
                  Was du uns anvertraust, bewahren wir. Was du löschst, ist fort.
                  Wir sammeln keine Daten, die wir nicht brauchen, und wir geben nichts weiter, was uns nicht gehört.
                </p>
              </div>
            </div>

          </div>

          {/* Rechtlicher Hinweis */}
          <div className="rounded-[28px] p-8 sm:p-10" style={{ background: '#F6F1E8', border: '1px solid #EDE4D8' }}>
            <h3 className="text-lg font-bold mb-4" style={{ color: '#4A3428', fontFamily: 'Cormorant Garamond, serif' }}>Der feine, aber wichtige Druck</h3>
            <div className="space-y-3 text-sm leading-relaxed" style={{ color: '#6B5B4F' }}>
              <p>
                <strong>Angaben gemäß § 5 TMG</strong><br />
                Verantwortlich für den Inhalt dieser Seite:<br />
                Alaa Alali
              </p>
              <p>
                <strong>Kontakt:</strong><br />
                E-Mail: hello@messagefuture.me
              </p>
              <p>
                <strong>Haftungshinweis:</strong><br />
                Trotz sorgfältiger inhaltlicher Kontrolle übernehmen wir keine Haftung für die Inhalte externer Links. Für den Inhalt der verlinkten Seiten sind ausschließlich deren Betreiber verantwortlich.
              </p>
              <p>
                <strong>Urheberrecht:</strong><br />
                Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Beiträge Dritter sind als solche gekennzeichnet.
              </p>
            </div>
          </div>

        </motion.div>
      </main>

      <footer className="border-t px-6 py-12 text-center" style={{ borderColor: '#EDE4D8', background: '#EDE4D8' }}>
        <p className="text-sm" style={{ color: '#6B5B4F' }}>Von Alaa. Für dich. Und dein späteres Ich.</p>
      </footer>
    </div>
  )
}
