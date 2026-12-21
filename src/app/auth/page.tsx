'use client'
export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Mail, ArrowRight, AlertCircle, CheckCircle2, Lock, Eye, EyeOff, KeyRound, ShieldCheck, Zap, Orbit } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useI18n } from '@/lib/i18n'

export default function AuthPage() {
  const router = useRouter()
  const { t, dir, locale } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loginMethod, setLoginMethod] = useState<'magic' | 'password'>('magic')
  const [showPassword, setShowPassword] = useState(false)
  
  const supabase = createClient()

  const getFriendlyAuthError = (message?: string) => {
    if (!message) return t('authErrorDefault')
    const lower = message.toLowerCase()

    if (lower.includes('failed to fetch')) {
      return t('authErrorFetch')
    }

    if (lower.includes('email') && lower.includes('invalid')) {
      return t('authErrorEmail')
    }

    if (lower.includes('rate limit') || lower.includes('too many')) {
      return t('authErrorRateLimit')
    }

    if (lower.includes('invalid login credentials')) {
      return t('authErrorCredentials')
    }

    // Provider/internal errors (e.g. "invalid api key") are useless and
    // confusing for users — map them to the generic send error.
    if (lower.includes('invalid api key') || lower.includes('api key') || lower.includes('internal server')) {
      return t('authSendError')
    }

    return message
  }

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    // Validierung
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email.trim()) {
      setError(t('authErrorEmail'))
      return
    }
    if (!emailRegex.test(email.trim())) {
      setError(t('authErrorEmail'))
      return
    }
    
    setLoading(true)
    
    try {
      const res = await fetch('/api/auth/send-magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), language: locale }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('authSendError'))
      setSent(true)
    } catch (err: any) {
      setError(getFriendlyAuthError(err.message))
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    // Validierung
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email.trim()) {
      setError(t('authErrorEmail'))
      return
    }
    if (!emailRegex.test(email.trim())) {
      setError(t('authErrorEmail'))
      return
    }
    if (!password) {
      setError(t('authPasswordRequired'))
      return
    }
    
    setLoading(true)
    
    try {
      // Try to sign in with password
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      
      if (error) {
        // If user doesn't exist, sign them up
        if (error.message.includes('Invalid login credentials')) {
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email,
            password,
          })
          
          if (signUpError) throw signUpError
          
          // Auto sign in after signup
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          })
          
          if (signInError) throw signInError
        } else {
          throw error
        }
      }
      
      // Sync language preference from profile
      try {
        const { data: { user: freshUser } } = await supabase.auth.getUser()
        if (freshUser) {
          const { data: profile } = await (supabase
            .from('profiles') as any)
            .select('preferred_language')
            .eq('id', freshUser.id)
            .single()
          if (profile?.preferred_language) {
            localStorage.setItem('mfm-language', profile.preferred_language)
          }
        }
      } catch {
        // non-critical
      }

      // Success - redirect
      router.push('/dashboard')
    } catch (err: any) {
      setError(getFriendlyAuthError(err.message || t('authErrorDefault')))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="mfm-page relative overflow-hidden px-5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-md mx-auto pt-20"
        >
          <div className="mfm-surface-strong rounded-[28px] p-8">
            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 12 }}
                className="mb-6"
              >
                <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto bg-success-light">
                  <CheckCircle2 className="w-10 h-10 text-success" />
                </div>
              </motion.div>
              
              <h2 className="text-3xl font-bold mb-3 text-ink">
                {t('authBadge')}
              </h2>
              
              <p className="mb-7 text-sm leading-relaxed text-ink-light">
                {t('authMagicSentText', { email })}
              </p>
              
              <Link href="/">
                <Button variant="secondary" className="mfm-pressable">{t('back')}</Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="mfm-page relative overflow-hidden px-5">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 -left-16 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />
      </div>
      <div className="relative z-10 max-w-6xl mx-auto grid min-h-screen lg:grid-cols-[0.95fr_1.05fr] gap-10 items-center py-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="hidden lg:block"
        >
          <BrandLogo size="lg" className="mb-12" />
          <h1 className="max-w-xl text-6xl font-bold leading-[0.95] text-ink">
            {t('authTitle')}
          </h1>
          <p className="mt-7 max-w-lg text-xl leading-relaxed text-ink-light">
            {t('authText')}
          </p>
          <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/60 px-4 py-2 text-xs font-semibold text-primary">
            <Zap className="w-4 h-4" />
            {t('authBadge')}
          </div>
          <div className="mt-10 grid gap-3 max-w-md">
            {[
              [t('authBadge'), ''],
              [t('ritualSealHeading'), t('ritualSealLead')],
              [t('openSealed'), t('dashText')],
            ].map(([title, text]) => (
              <div key={title} className="mfm-surface rounded-2xl px-5 py-4 flex gap-3">
                <ShieldCheck className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-ink">{title}</p>
                  <p className="text-sm text-ink-light">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-md mx-auto"
        >
          <div className="mb-6 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-ink-light hover:text-primary transition-colors"
            >
              <ArrowRight className={`w-4 h-4 rotate-180 ${dir === 'rtl' ? 'rtl-flip' : ''}`} />
              {t('back')}
            </Link>
            <LanguageSwitcher />
          </div>

          <div className="mfm-surface-strong mfm-neon-shell rounded-[30px] p-7 sm:p-8 overflow-hidden">
            <div className="mfm-atmo-grid" />
            <div className="mb-8">
              <BrandLogo size="md" className="mb-8 lg:hidden" />
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary mb-3">
                {t('openKey')}
              </p>
              <h1 className="text-3xl font-bold mb-2 text-ink">
                {t('authTitle')}
              </h1>
              <p className="text-sm leading-relaxed text-ink-light">
                {t('authText')}
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                <Orbit className="w-4 h-4" />
                {t('authBadge')}
              </div>
            </div>

          {/* Login Method Toggle */}
          <div className="grid grid-cols-2 gap-2 mb-6 rounded-2xl bg-parchment p-1">
            <button
              type="button"
              onClick={() => setLoginMethod('magic')}
              className={`mfm-pressable flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold ${
                loginMethod === 'magic' ? 'bg-primary text-white shadow-sm' : 'text-ink-light hover:text-ink'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              {t('openKey')}
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod('password')}
              className={`mfm-pressable flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold ${
                loginMethod === 'password' ? 'bg-primary text-white shadow-sm' : 'text-ink-light hover:text-ink'
              }`}
            >
              <Lock className="w-4 h-4" />
              {t('authPassword')}
            </button>
          </div>

          {loginMethod === 'magic' ? (
            <form onSubmit={handleMagicLink} noValidate className="space-y-5">
              <Input
                type="email"
                label={t('authEmailLabel')}
                placeholder={t('authEmailPlaceholder')}
                icon={<Mail className="w-5 h-5" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'auth-error' : undefined}
                required
              />

              {error && (
                <motion.div
                  id="auth-error"
                  role="alert"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="p-4 rounded-xl border flex items-start gap-3"
                  style={{
                    background: 'rgba(220, 38, 38, 0.05)',
                    borderColor: 'var(--error)',
                    color: 'var(--error)'
                  }}
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <p className="text-sm">{error}</p>
                </motion.div>
              )}

              <Button type="submit" className="w-full mfm-pressable" loading={loading} size="lg">
                {loading ? '...' : t('login')}
              </Button>

              <p className="text-center text-xs leading-relaxed text-ink-muted">
                <span className="italic">{t('authBadge')}</span>
              </p>
            </form>
          ) : (
            <form onSubmit={handlePasswordLogin} noValidate className="space-y-5">
              <Input
                type="email"
                label={t('authEmailLabel')}
                placeholder={t('authEmailPlaceholder')}
                icon={<Mail className="w-5 h-5" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'auth-error' : undefined}
                required
              />

              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  label={t('authPassword')}
                  placeholder={t('authPasswordPlaceholder')}
                  icon={<Lock className="w-5 h-5" />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'auth-error' : undefined}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={t('authPassword')}
                  className="absolute right-3 top-9"
                  style={{ color: 'var(--ink-light)' }}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <div className="text-right -mt-3">
                <Link href="/auth/reset-password" className="text-xs font-medium text-ink-light hover:text-primary transition-colors">
                  {t('authForgotPassword')}
                </Link>
              </div>

              {error && (
                <motion.div
                  id="auth-error"
                  role="alert"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="p-4 rounded-xl border flex items-start gap-3"
                  style={{
                    background: 'rgba(220, 38, 38, 0.05)',
                    borderColor: 'var(--error)',
                    color: 'var(--error)'
                  }}
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <p className="text-sm">{error}</p>
                </motion.div>
              )}

              <Button type="submit" className="w-full mfm-pressable" loading={loading} size="lg">
                {loading ? '...' : t('login')}
              </Button>

              <p className="text-center text-xs leading-relaxed text-ink-muted">
                {t('authFirstLogin')}
              </p>
            </form>
          )}


        </div>
      </motion.div>
      </div>
    </div>
  )
}
