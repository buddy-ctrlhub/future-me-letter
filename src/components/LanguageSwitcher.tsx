'use client'

import { Languages } from 'lucide-react'
import { useI18n, Locale } from '@/lib/i18n'
import { createClient } from '@/lib/supabase/client'

const order: Locale[] = ['de', 'ar', 'en']

export function LanguageSwitcher() {
  const { locale, setLocale, locales } = useI18n()

  const handleChange = async (item: Locale) => {
    setLocale(item)
    try {
      const supabase = createClient()
      if (!supabase) return
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await (supabase.from('profiles') as any).upsert({
          id: user.id,
          preferred_language: item,
          updated_at: new Date().toISOString()
        })
      }
    } catch {
      // silently fail — language still works locally
    }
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
