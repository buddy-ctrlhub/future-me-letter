'use client'
export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Clock, Lock, Mail, Menu, ShieldCheck, Feather, X } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useI18n } from '@/lib/i18n'

export default function HomePage() {
  const { t, dir } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuBtnRef = useRef<HTMLButtonElement>(null)

  // Escape closes the mobile menu and returns focus to its trigger.
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuBtnRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])
  const features = [
    {
      icon: Mail,
      title: t('homeFeatureWriteTitle'),
      description: t('homeFeatureWriteText'),
    },
    {
      icon: Lock,
      title: t('homeFeatureSealTitle'),
      description: t('homeFeatureSealText'),
    },
    {
      icon: Clock,
      title: t('homeFeatureDeliverTitle'),
      description: t('homeFeatureDeliverText'),
    },
  ]
  const steps = [t('homeStepWrite'), t('homeStepSeal'), t('homeStepReturn')]

  return (
    <div className="min-h-screen overflow-hidden text-ink" style={{ backgroundColor: 'var(--parchment-light)' }}>
      {/* Decorative floating elements */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_14%,rgba(114,47,55,.13),transparent_30%),radial-gradient(circle_at_85%_12%,rgba(46,81,96,.13),transparent_26%),linear-gradient(135deg,#fffaf4_0%,#f3eadf_52%,#e8dccd_100%)]" />
        <motion.div
          className="absolute -top-24 -right-24 h-96 w-96 rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)', filter: 'blur(80px)' }}
          animate={{ y: [0, -30, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-32 left-10 h-[30rem] w-[30rem] rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, var(--gold) 0%, transparent 70%)', filter: 'blur(100px)' }}
          animate={{ y: [0, 40, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />
      </div>

      <nav className="relative z-50 px-5 py-5 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <BrandLogo size="md" />
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/faq" className="hidden text-sm font-semibold text-ink-light transition hover:text-primary sm:inline">
              {t('navFaq')}
            </Link>
            <Link href="/privacy" className="hidden text-sm font-semibold text-ink-light transition hover:text-primary sm:inline">
              {t('navPrivacy')}
            </Link>
            <Link href="/impressum" className="hidden text-sm font-semibold text-ink-light transition hover:text-primary sm:inline">
              {t('navImpressum')}
            </Link>

            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>

            <Link
              href="/auth"
              className="rounded-xl border border-primary/30 bg-white/65 px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
            >
              {t('login')}
            </Link>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={t('navMenu')}
              className="grid h-10 w-10 place-items-center rounded-xl border border-primary/20 bg-white/65 text-primary transition hover:bg-white sm:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto mt-3 max-w-7xl sm:hidden"
            >
              <div className="mfm-surface flex flex-col gap-1 rounded-2xl border border-parchment-dark bg-white/90 p-2 shadow-lg">
                {[
                  ['/faq', t('navFaq')],
                  ['/privacy', t('navPrivacy')],
                  ['/impressum', t('navImpressum')],
                  ['/dashboard', t('dashboard')],
                ].map(([href, label]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-4 py-3 text-sm font-semibold text-ink-light transition hover:bg-parchment hover:text-primary"
                  >
                    {label}
                  </Link>
                ))}
                <div className="mt-1 border-t border-parchment-dark px-2 pt-3 pb-1">
                  <LanguageSwitcher />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main className="relative z-10 px-5 pb-14 sm:px-8 lg:px-12">
        <section className="mx-auto grid max-w-4xl items-start gap-8 pt-8 pb-14 lg:min-h-[calc(100vh-84px)] lg:items-center lg:py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/65 px-4 py-2 text-sm font-semibold text-primary">
              <Feather className="h-4 w-4" />
              {t('homeHeroBadge')}
            </div>

            <div>
              <h1 className="max-w-4xl text-5xl font-bold leading-[0.98] text-ink sm:text-6xl lg:text-7xl">
                {t('homeHeroTitleA')}
                {' '}
                <span className="bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent italic">
                  {t('homeHeroTitleB')}
                </span>
              </h1>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1, delay: 0.5 }}
                className="mt-6 h-px w-24 origin-left rounded-full bg-gradient-to-r from-gold to-transparent"
              />
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-light">
                {t('homeHeroText')}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-3">
              <Link
                href="/auth"
                className="group inline-flex items-center justify-center gap-3 rounded-2xl bg-primary px-7 py-4 font-semibold text-white shadow-lg transition-all hover:bg-primary-light hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>{t('homeStartNow')}</span>
                <ArrowRight className={`h-5 w-5 transition-transform group-hover:translate-x-1 ${dir === 'rtl' ? 'rtl-flip' : ''}`} />
              </Link>
              <Link
                href="/faq"
                className="group inline-flex items-center justify-center gap-2 rounded-2xl border border-parchment-dark bg-white/50 px-7 py-4 font-semibold text-ink-light transition-all hover:bg-white hover:text-ink hover:shadow-md"
              >
                <span>{t('homeHowItWorks')}</span>
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {steps.map((label, index) => (
                <motion.div
                  key={label}
                  className="rounded-2xl border border-white/70 bg-white/60 p-4 shadow-sm hover:shadow-md hover:border-primary/20 transition-all"
                  whileHover={{ y: -2 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">0{index + 1}</p>
                  <p className="mt-1 font-semibold text-ink">{label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>


        </section>

        <section className="mx-auto max-w-7xl py-24" style={{ background: 'var(--parchment)' }}>
          <div className="mb-14 max-w-2xl px-6 lg:px-12">
            <h2 className="text-4xl font-bold text-ink">{t('homeHowTitle')}</h2>
            <div className="mt-4 h-px w-16 rounded-full bg-gold" />
            <p className="mt-4 text-lg text-ink-light">{t('homeHowText')}</p>
          </div>

          <div className="grid gap-6 px-6 lg:px-12 md:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ delay: index * 0.12, duration: 0.55 }}
                  className="rounded-[24px] border border-parchment-dark bg-white/80 p-8 text-center shadow-sm"
                >
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-light">
                    <Icon className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="mt-6 text-2xl font-bold text-ink">{feature.title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-light">{feature.description}</p>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* Quote Section */}
        <section className="mx-auto max-w-4xl px-6 py-28 text-center lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="mx-auto mb-8 h-px w-16 rounded-full bg-gold" />
            <p className="text-2xl leading-relaxed md:text-4xl font-serif" style={{ color: 'var(--ink)' }}>
              {t('homeQuote').split('{highlight}')[0]}
              <span className="italic text-primary">{t('homeQuoteHighlight')}</span>
              {t('homeQuote').split('{highlight}')[1]}
            </p>
            <div className="mx-auto mt-8 h-px w-16 rounded-full bg-gold" />
          </motion.div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-24 lg:px-12" style={{ backgroundImage: 'linear-gradient(135deg, var(--rose-soft) 0%, var(--parchment) 100%)' }}>
          <div className="mx-auto max-w-3xl text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-gold" />
            <h2 className="mt-6 text-4xl font-bold text-ink">{t('homeFinalTitle')}</h2>
            <div className="mx-auto mt-4 h-px w-16 rounded-full bg-gold" />
            <p className="mt-6 text-xl leading-relaxed text-ink-light">
              {t('homeFinalText')}
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/auth" className="inline-flex items-center gap-3 rounded-2xl bg-gradient-to-br from-primary to-primary-light px-10 py-4 text-lg font-semibold text-white shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl">
                {t('homeFinalCta')}
                <ArrowRight className={`h-5 w-5 ${dir === 'rtl' ? 'rtl-flip' : ''}`} />
              </Link>

            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-parchment-dark px-6 py-12 lg:px-12" style={{ backgroundColor: 'var(--parchment-dark)' }}>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 sm:flex-row">
          <BrandLogo size="sm" />
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-medium text-ink-light sm:gap-8">
            <Link href="/faq" className="hover:text-primary transition-colors">{t('navFaq')}</Link>
            <Link href="/privacy" className="hover:text-primary transition-colors">{t('navPrivacy')}</Link>
            <Link href="/impressum" className="hover:text-primary transition-colors">{t('navImpressum')}</Link>
            <Link href="/dashboard" className="hover:text-primary transition-colors">{t('dashboard')}</Link>
          </div>
          <p className="text-sm text-ink-muted">{t('homeFooter')}</p>
        </div>
      </footer>
    </div>
  )
}
