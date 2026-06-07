import type { Metadata } from 'next'
import './globals.css'
import { ToastProvider } from '@/components/Toast'
import { CommandPalette } from '@/components/CommandPalette'
import { CookieConsent } from '@/components/CookieConsent'
import { I18nProvider } from '@/lib/i18n'

export const metadata: Metadata = {
  title: 'Message Future Me | Briefe an dein späteres Ich',
  description: 'Schreibe heute einen Brief an dein zukünftiges Ich. Empfange ihn per E-Mail an einem Tag, den du selbst wählst. Kostenlos, sicher, persönlich.',
  keywords: ['Brief an mich selbst', 'Zukunft', 'Erinnerung', 'Persönlich', 'Email'],
  authors: [{ name: 'Alaa', url: 'https://messagefuture.me' }],
  creator: 'Alaa',
  publisher: 'Alaa',
  openGraph: {
    title: 'Message Future Me | Briefe an dein späteres Ich',
    description: 'Schreibe heute einen Brief an dein zukünftiges Ich.',
    type: 'website',
    locale: 'de_DE',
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
          <ToastProvider>
            <CommandPalette />
            <CookieConsent />
            {children}
          </ToastProvider>
        </I18nProvider>
      </body>
    </html>
  )
}
