'use client'
export const dynamic = 'force-dynamic'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { CheckCircle2, XCircle } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

function MagicLinkHandler() {
  const searchParams = useSearchParams()
  const { t, locale, setLocale } = useI18n()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    const token = searchParams.get('token')
    const language = searchParams.get('language') || searchParams.get('lang')
    if ((language === 'de' || language === 'en' || language === 'ar') && locale !== language) {
      setLocale(language)
      return
    }
    if (!token) {
      setStatus('error')
      setErrorMsg(t('magicMissingToken'))
      return
    }

    fetch('/api/auth/verify-magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(r => r.json())
      .then((data) => {
        if (data.success) {
          // The verify response set the httpOnly session cookies; this page
          // never sees a token.
          setStatus('success')
          setTimeout(() => { window.location.replace('/dashboard') }, 500)
        } else {
          setStatus('error')
          setErrorMsg(data.error || t('magicExpired'))
        }
      })
      .catch(() => {
        setStatus('error')
        setErrorMsg(t('magicNetworkError'))
      })
  }, [searchParams, locale, setLocale, t])

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center px-6 max-w-md"
    >
      {status === 'loading' && (
        <>
          <div className="w-16 h-16 border-4 rounded-full animate-spin mx-auto mb-6" style={{ borderColor: '#F5EDE4', borderTopColor: '#722F37' }} />
          <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Cormorant Garamond', serif", color: '#4A3428' }}>
            {t('magicLoadingTitle')}
          </h1>
        </>
      )}
      {status === 'success' && (
        <>
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ background: '#D1FAE5' }}>
            <CheckCircle2 className="w-10 h-10" style={{ color: '#059669' }} />
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Cormorant Garamond', serif", color: '#4A3428' }}>
            {t('magicSuccessTitle')}
          </h1>
          <p style={{ color: '#6B5B4F' }}>{t('magicSuccessText')}</p>
        </>
      )}
      {status === 'error' && (
        <>
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ background: '#FEF2F2' }}>
            <XCircle className="w-10 h-10" style={{ color: '#DC2626' }} />
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Cormorant Garamond', serif", color: '#4A3428' }}>
            {t('magicInvalidTitle')}
          </h1>
          <p className="mb-6" style={{ color: '#6B5B4F' }}>{errorMsg}</p>
          <Link href="/auth" className="inline-block px-6 py-3 rounded-xl text-white font-semibold" style={{ background: '#722F37' }}>
            {t('magicLoginButton')}
          </Link>
        </>
      )}
    </motion.div>
  )
}

export default function MagicLinkPage() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#FDF8F3' }}>
      <Suspense fallback={
        <div className="w-16 h-16 border-4 rounded-full animate-spin" style={{ borderColor: '#F5EDE4', borderTopColor: '#722F37' }} />
      }>
        <MagicLinkHandler />
      </Suspense>
    </div>
  )
}
