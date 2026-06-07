'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Home, Search, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { BrandLogo } from '@/components/BrandLogo'
import { useI18n, Locale } from '@/lib/i18n'


const notFoundCopy: Record<Locale, { title: string; text: string; home: string; dashboard: string }> = {
  de: {
    title: 'Dieser Bereich ist verschlossen',
    text: 'Für diesen Pfad gibt es gerade keine Zeitkapsel. Geh zurück zu deinen Zeitkapseln oder starte neu.',
    home: 'Zurück zur Startseite',
    dashboard: 'Zu meinen Zeitkapseln',
  },
  en: {
    title: 'This area is locked',
    text: 'There is no time capsule for this path right now. Go back to your time capsules or start again.',
    home: 'Back to home',
    dashboard: 'To my time capsules',
  },
  ar: {
    title: 'هذه المنطقة مغلقة',
    text: 'لا توجد كبسولة زمنية لهذا المسار الآن. ارجع إلى كبسولاتك أو ابدأ من جديد.',
    home: 'رجوع إلى البداية',
    dashboard: 'إلى كبسولاتي',
  },
}

export default function NotFound() {
  const { locale } = useI18n()
  const copy = notFoundCopy[locale]

  return (
    <div className="mfm-page min-h-screen flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md mfm-surface-strong rounded-[28px] p-8"
      >
        <div className="mb-7 flex justify-center">
          <BrandLogo size="md" />
        </div>

        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="w-24 h-24 rounded-full mx-auto mb-8 flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)' }}
        >
          <Search className="w-12 h-12 text-white" />
        </motion.div>

        {/* Text */}
        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-6xl font-bold mb-4"
          style={{ color: '#4A3428', fontFamily: 'Cormorant Garamond, serif' }}
        >
          404
        </motion.h1>

        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-2xl font-semibold mb-4"
          style={{ color: '#4A3428' }}
        >
          {copy.title}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-lg mb-8"
          style={{ color: '#6B5B4F' }}
        >
          {copy.text}
        </motion.p>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <Link href="/">
            <Button variant="secondary">
              <Home className="w-4 h-4" />
              {copy.home}
            </Button>
          </Link>
          <Link href='/dashboard'>
            <Button>
              <KeyRound className="w-4 h-4" />
              {copy.dashboard}
            </Button>
          </Link>
        </motion.div>
      </motion.div>
    </div>
  )
}
