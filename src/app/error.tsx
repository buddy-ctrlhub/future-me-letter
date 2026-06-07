'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { BrandLogo } from '@/components/BrandLogo'
import { useI18n, Locale } from '@/lib/i18n'

const errorCopy: Record<Locale, { title: string; text: string; retry: string; home: string }> = {
  de: {
    title: 'Kurz hängengeblieben',
    text: 'Der Bereich konnte gerade nicht sauber geladen werden. Deine Zeitkapseln sind sicher, wir starten diesen Schritt neu.',
    retry: 'Erneut versuchen',
    home: 'Zur Startseite',
  },
  en: {
    title: 'Caught for a moment',
    text: 'This area could not load cleanly. Your time capsules are safe, and we can restart this step.',
    retry: 'Try again',
    home: 'To home',
  },
  ar: {
    title: 'توقفنا للحظة',
    text: 'لم يتم تحميل هذا الجزء بشكل نظيف. كبسولاتك آمنة، ويمكننا إعادة هذه الخطوة.',
    retry: 'حاول مرة أخرى',
    home: 'إلى البداية',
  },
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const { locale } = useI18n()
  const copy = errorCopy[locale]

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="mfm-page min-h-screen flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl mfm-surface-strong rounded-[28px] p-8 text-center"
      >
        <div className="mb-6 flex justify-center">
          <BrandLogo size="md" />
        </div>
        <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center bg-red-50 border border-red-200">
          <AlertTriangle className="w-8 h-8 text-red-600" />
        </div>
        <h1 className="text-3xl font-bold text-ink mb-2">{copy.title}</h1>
        <p className="text-ink-light mb-7">
          {copy.text}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={reset}>
            <RefreshCw className="w-4 h-4" />
            {copy.retry}
          </Button>
          <Link href="/">
            <Button variant="secondary">
              <Home className="w-4 h-4" />
              {copy.home}
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
