'use client'

import { Languages } from 'lucide-react'
import { Locale, useI18n } from '@/lib/i18n'

const order: Locale[] = ['de', 'ar', 'en']
const labels: Record<Locale, string> = {
  de: 'Deutsch',
  en: 'English',
  ar: 'العربية',
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n()

  return (
    // Bottom corner: never collides with page headers or hero content.
    <div className="fixed bottom-4 left-4 z-40 print:hidden">
      <div className="flex items-center rounded-xl border border-primary/15 bg-white/65 p-0.5 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-0.5">
          <div className="hidden h-8 w-8 items-center justify-center rounded-lg text-primary md:flex">
            <Languages className="h-3.5 w-3.5" />
          </div>
          {order.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setLocale(item)}
              className={`h-7 rounded-lg px-2 text-[11px] font-bold tracking-wider transition sm:h-8 sm:rounded-lg sm:px-2.5 sm:text-xs ${
                locale === item ? 'bg-primary text-white shadow-sm' : 'text-ink-light hover:bg-parchment'
              }`}
              aria-label={labels[item]}
              title={labels[item]}
            >
              {item.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
