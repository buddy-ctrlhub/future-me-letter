import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Courier_Prime } from 'next/font/google'
import './globals.css'
import { ToastProvider } from '@/components/Toast'
import { CommandPalette } from '@/components/CommandPalette'
import { CookieConsent } from '@/components/CookieConsent'
import { I18nProvider } from '@/lib/i18n'
import { MotionProvider } from '@/components/MotionProvider'

// Self-hosted through next/font: no request to Google at runtime, so no visitor
// IP ever reaches Google (the privacy page promises exactly that).
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
})
const courier = Courier_Prime({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-mono',
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FDF8F3',
}

export const metadata: Metadata = {
  metadataBase: new URL('https://www.messagefutureme.xyz'),
  title: 'Message Future Me | Briefe an dein späteres Ich',
  description: 'Schreibe heute einen Brief an dein zukünftiges Ich. Letters to your future self, delivered by email on the day you choose. رسالة إلى نفسي في المستقبل. Kostenlos, sicher, persönlich.',
  keywords: [
    'Brief an mich selbst',
    'Zukunft',
    'Erinnerung',
    'Persönlich',
    'Email',
    'letter to my future self',
    'time capsule',
    'رسالة إلى نفسي في المستقبل',
  ],
  authors: [{ name: 'Alaa', url: 'https://www.messagefutureme.xyz' }],
  creator: 'Alaa',
  publisher: 'Alaa',
  openGraph: {
    title: 'Message Future Me | Briefe an dein späteres Ich',
    description: 'Schreibe heute einen Brief an dein zukünftiges Ich. Letters to your future self.',
    type: 'website',
    url: 'https://www.messagefutureme.xyz',
    locale: 'de_DE',
    alternateLocale: ['en_US', 'ar_SA'],
    siteName: 'Message Future Me',
  },
  icons: {
    icon: '/favicon.svg',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="de" suppressHydrationWarning className={`${cormorant.variable} ${courier.variable}`}>
      <body className="antialiased overflow-x-hidden">
        <I18nProvider>
          <MotionProvider>
          <ToastProvider>
            <CommandPalette />
            <CookieConsent />
            {children}
          </ToastProvider>
          </MotionProvider>
        </I18nProvider>
      </body>
    </html>
  )
}
