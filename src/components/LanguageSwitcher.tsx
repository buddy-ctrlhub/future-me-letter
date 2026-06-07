'use client'

import { Languages } from 'lucide-react'
import { useI18n, Locale } from '@/lib/i18n'

const order: Locale[] = ['de', 'ar', 'en']

export function LanguageSwitcher() {
  const { locale, setLocale, locales } = useI18n()

  return (
    <div className="fixed right-3 top-[76px] z-[70] rounded-xl border border-primary/15 bg-white/88 p-0.5 shadow-lg backdrop-blur-md md:right-4 md:rounded-2xl md:p-1">
      <div className="flex items-center gap-0.5 sm:gap-1">
        <div className="hidden h-9 w-9 items-center justify-center rounded-xl text-primary lg:flex">
          <Languages className="h-4 w-4" />
        </div>
        {order.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setLocale(item)}
            className={`h-7 rounded-lg px-2 text-[11px] font-bold transition sm:h-9 sm:rounded-xl sm:px-3 sm:text-xs ${
              locale === item ? 'bg-primary text-white shadow-sm' : 'text-ink-light hover:bg-parchment'
            }`}
            aria-label={locales[item].label}
            title={locales[item].label}
          >
            {locales[item].short}
          </button>
        ))}
      </div>
    </div>
  )
}
