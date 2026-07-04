'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ChevronDown, Feather } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { useI18n } from '@/lib/i18n'

const faqItems = [
  { q: 'faqQ1', a: 'faqA1' },
  { q: 'faqQ2', a: 'faqA2' },
  { q: 'faqQ3', a: 'faqA3' },
  { q: 'faqQ4', a: 'faqA4' },
  { q: 'faqQ5', a: 'faqA5' },
  { q: 'faqQ6', a: 'faqA6' },
  { q: 'faqQ7', a: 'faqA7' },
  { q: 'faqQ8', a: 'faqA8' },
]

export default function FAQPage() {
  const { t } = useI18n()
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="min-h-screen" style={{ background: '#FDF8F3' }}>
      <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: 'rgba(255, 251, 247, 0.9)', borderColor: '#EDE4D8' }}>
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-70" style={{ color: '#6B5B4F' }}>
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">{t('backToHome')}</span>
          </Link>
          <BrandLogo size="sm" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-16">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 bg-gradient-to-br from-primary to-primary-light">
            <Feather className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold mb-4" style={{ color: '#4A3428', fontFamily: 'Georgia, serif' }}>{t('faqTitle')}</h1>
          <p className="text-lg" style={{ color: '#6B5B4F' }}>{t('faqDesc')}</p>
        </motion.div>

        <div className="space-y-4">
          {faqItems.map((item, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
              className="rounded-2xl border overflow-hidden" style={{ background: '#FFFBF7', borderColor: openIndex === index ? '#722F37' : '#EDE4D8' }}>
              <button onClick={() => setOpenIndex(openIndex === index ? null : index)}
                aria-expanded={openIndex === index}
                className="w-full px-6 py-5 flex items-center justify-between text-left">
                <span className="font-semibold text-lg pr-4" style={{ color: '#4A3428' }}>{t(item.q)}</span>
                <ChevronDown className={`w-5 h-5 flex-shrink-0 transition-transform ${openIndex === index ? 'rotate-180' : ''}`} style={{ color: '#722F37' }} />
              </button>
              <AnimatePresence initial={false}>
                {openIndex === index && (
                  <motion.div key="answer" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: 'easeInOut' }} className="overflow-hidden">
                    <p className="px-6 pb-5 text-base leading-relaxed" style={{ color: '#6B5B4F' }}>{t(item.a)}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="mt-16 text-center p-8 rounded-2xl border" style={{ background: 'linear-gradient(135deg, rgba(114, 47, 55, 0.05) 0%, rgba(139, 58, 68, 0.05) 100%)', borderColor: 'rgba(114, 47, 55, 0.2)' }}>
          <h2 className="text-xl font-bold mb-2" style={{ color: '#4A3428' }}>{t('faqContactTitle')}</h2>
          <p className="mb-4" style={{ color: '#6B5B4F' }}>{t('faqContactText')}</p>
          <a href="mailto:hello@messagefuture.me" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-white transition-all hover:scale-[1.02] bg-gradient-to-br from-primary to-primary-light">{t('faqContactBtn')}</a>
        </motion.div>
      </main>

      <footer className="border-t border-parchment-dark bg-[#EDE4D8] px-6 py-12">
        <div className="max-w-3xl mx-auto flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <Feather className="w-5 h-5 text-primary" />
            <span className="font-semibold text-ink">Message Future Me</span>
          </div>
          <div className="flex items-center gap-6 text-sm font-medium text-ink-light">
            <Link href="/" className="hover:text-primary transition-colors">{t('navHome')}</Link>
            <Link href="/privacy" className="hover:text-primary transition-colors">{t('navPrivacy')}</Link>
            <Link href="/impressum" className="hover:text-primary transition-colors">{t('navImpressum')}</Link>
            <Link href="/dashboard" className="hover:text-primary transition-colors">{t('dashboard')}</Link>
          </div>
          </div>
      </footer>
    </div>
  )
}
