'use client'

import { Languages } from 'lucide-react'
import { Locale } from '@/lib/i18n'

const STORAGE_KEY = 'mfm-language'
const order: Locale[] = ['de', 'ar', 'en']

export function LanguageSwitcher() {
  const current = (typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) || 'de' : 'de') as Locale

  const handleChange = (item: Locale) => {
    localStorage.setItem(STORAGE_KEY, item)
    document.documentElement.lang = item
    document.documentElement.dir = item === 'ar' ? 'rtl' : 'ltr'
    window.location.reload()
  }

  return (
    <div className="flex items-center rounded-xl border border-primary/15 bg-white/65 p-0.5 shadow-sm backdrop-blur-md md:rounded-xl md:p-0.5">
      <div className="flex items-center gap-0.5">
        <div className="hidden h-8 w-8 items-center justify-center rounded-lg text-primary md:flex">
          <Languages className="h-3.5 w-3.5" />
        </div>
        {order.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => handleChange(item)}
            className={`h-7 rounded-lg px-2 text-[11px] font-bold tracking-wider transition sm:h-8 sm:rounded-lg sm:px-2.5 sm:text-xs ${
              current === item ? 'bg-primary text-white shadow-sm' : 'text-ink-light hover:bg-parchment'
            }`}
            aria-label={item === 'de' ? 'Deutsch' : item === 'en' ? 'English' : 'العربية'}
            title={item === 'de' ? 'Deutsch' : item === 'en' ? 'English' : 'العربية'}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  )
}
