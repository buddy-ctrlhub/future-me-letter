'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

export function CookieConsent() {
  const { t } = useI18n()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (localStorage.getItem('mfm-cookie-consent')) return
    // Never cover an open modal (the letter ritual owns the screen):
    // wait until no aria-modal dialog is present, then ask.
    const timer = window.setInterval(() => {
      if (document.querySelector('[aria-modal="true"]')) return
      setShow(true)
      window.clearInterval(timer)
    }, 800)
    return () => window.clearInterval(timer)
  }, [])

  const accept = () => {
    localStorage.setItem('mfm-cookie-consent', 'accepted')
    setShow(false)
    // Pre-request microphone permission while we have a user gesture
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => stream.getTracks().forEach(t => t.stop()))
        .catch(() => {/* user denied — VoiceMemoRecorder handles this gracefully */})
    }
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 200 }}
          className="fixed bottom-6 left-4 right-4 z-[999] max-w-lg mx-auto"
        >
          <div className="rounded-2xl p-4 shadow-2xl border" style={{ 
            background: '#FFFBF7', 
            borderColor: '#EDE4D8',
            boxShadow: '0 16px 48px rgba(20, 18, 17, 0.18)'
          }}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#F6F1E8' }}>
                <ShieldCheck className="w-4 h-4" style={{ color: '#722F37' }} />
              </div>
              <p className="text-xs leading-relaxed flex-1" style={{ color: '#6B5B4F' }}>
                {t('cookieText')}
                <a href="/privacy" className="underline ml-1 whitespace-nowrap" style={{ color: '#722F37' }}>{t('cookieMore')}</a>
              </p>
              <button
                onClick={accept}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-90 whitespace-nowrap"
                style={{ background: 'linear-gradient(135deg, #5A1E24 0%, #7A3340 100%)' }}
              >
                {t('cookieOk')}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
