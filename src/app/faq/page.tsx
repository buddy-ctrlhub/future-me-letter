'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ChevronDown, Feather } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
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
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-16">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 bg-gradient-to-br from-primary to-primary-light">
            <Feather className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-serif text-4xl font-bold mb-4 text-ink">{t('faqTitle')}</h1>
          <p className="text-lg" style={{ color: '#6B5B4F' }}>{t('faqDesc')}</p>
        </motion.div>

        <div className="space-y-3">
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className={`overflow-hidden rounded-2xl border bg-surface transition-all duration-300 ${
                  isOpen
                    ? 'border-primary/40 shadow-md'
                    : 'border-parchment-dark shadow-sm hover:border-primary/25 hover:shadow-md'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className="group flex w-full items-center justify-between gap-4 px-6 py-5 text-start"
                >
                  <span className={`text-lg font-semibold transition-colors ${isOpen ? 'text-primary' : 'text-ink group-hover:text-primary'}`}>
                    {t(item.q)}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-full transition-colors ${
                      isOpen ? 'bg-primary text-white' : 'bg-primary/10 text-primary group-hover:bg-primary/20'
                    }`}
                    aria-hidden
                  >
                    <ChevronDown className="h-4 w-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="px-6 pb-6">
                        <div className="mb-4 h-px w-full bg-gradient-to-r from-primary/20 via-parchment-dark to-transparent" />
                        <p className="text-base leading-relaxed text-ink-light">{t(item.a)}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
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
