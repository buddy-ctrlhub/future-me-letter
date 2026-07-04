'use client'
export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Mail, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { BrandLogo } from '@/components/BrandLogo'
import { useI18n } from '@/lib/i18n'

/**
 * Sign-in — magic link only.
 *
 * There is deliberately no password and no separate sign-up: the product's
 * promise is "your inbox is your key" (letters return by email years later,
 * so the email address IS the account). First login creates the account.
 */
export default function AuthPage() {
  const { t, dir, locale } = useI18n()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmed = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(t('authErrorEmail'))
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/send-magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, language: locale }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('authSendError'))
      setSent(true)
    } catch (err: any) {
      setError(err.message || t('authSendError'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mfm-page relative min-h-screen overflow-hidden px-5" dir={dir}>
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 -left-16 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col justify-center py-12">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="mb-10">
            <BrandLogo size="md" />
          </div>

          {sent ? (
            <div className="mfm-surface-strong rounded-[28px] p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 12 }}
                className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-success-light"
              >
                <CheckCircle2 className="h-10 w-10 text-success" />
              </motion.div>
              <h1 className="mb-3 text-3xl font-bold text-ink">{t('authSentTitle')}</h1>
              <p className="mb-7 text-sm leading-relaxed text-ink-light">
                {t('authMagicSentText', { email: email.trim() })}
              </p>
              <Link href="/">
                <Button variant="secondary" className="mfm-pressable">{t('back')}</Button>
              </Link>
            </div>
          ) : (
            <div className="mfm-surface-strong rounded-[28px] p-8">
              <h1 className="text-3xl font-bold leading-tight text-ink">{t('authTitle')}</h1>
              <p className="mt-3 text-sm leading-relaxed text-ink-light">{t('authText')}</p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                <Input
                  id="auth-email"
                  data-testid="auth-email"
                  type="email"
                  autoComplete="email"
                  label={t('authEmailLabel')}
                  placeholder={t('authEmailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                <Button
                  type="submit"
                  data-testid="auth-submit"
                  className="mfm-pressable w-full"
                  size="lg"
                  disabled={loading}
                  loading={loading}
                >
                  <Mail className="h-5 w-5" />
                  {t('authSendLink')}
                </Button>
              </form>

              <p className="mt-5 text-center text-xs leading-relaxed text-ink-muted">
                {t('authNoPassword')}
              </p>
            </div>
          )}

          <Link
            href="/capsule/new"
            className="group mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:opacity-80"
          >
            {t('homeStartNow')}
            <ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 ${dir === 'rtl' ? 'rtl-flip' : ''}`} />
          </Link>
        </motion.div>
      </div>
    </div>
  )
}
