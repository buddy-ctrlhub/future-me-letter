import type { Metadata, Viewport } from 'next'
import './globals.css'
import { ToastProvider } from '@/components/Toast'
import { CommandPalette } from '@/components/CommandPalette'
import { CookieConsent } from '@/components/CookieConsent'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { I18nProvider } from '@/lib/i18n'
import { MotionProvider } from '@/components/MotionProvider'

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
    <html lang="de" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased overflow-x-hidden">
        <I18nProvider>
          <MotionProvider>
          <ToastProvider>
            <CommandPalette />
            <CookieConsent />
            <LanguageSwitcher />
            {children}
          </ToastProvider>
          </MotionProvider>
        </I18nProvider>
      </body>
    </html>
  )
}
