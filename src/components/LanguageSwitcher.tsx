'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { Locale, useI18n } from '@/lib/i18n'

const order: Locale[] = ['de', 'en', 'ar']

/* Jede Sprache in ihrer eigenen Schreibweise — so findet sie jeder sofort */
const nativeNames: Record<Locale, string> = {
  de: 'Deutsch',
  en: 'English',
  ar: 'العربية',
}

const menuLabel: Record<Locale, string> = {
  de: 'Sprache wählen',
  en: 'Choose language',
  ar: 'اختر اللغة',
}

/**
 * Sprachwahl als ruhiges Dropdown im Seitenkopf.
 * Zeigt die aktive Sprache in ihrer eigenen Schreibweise,
 * öffnet weich, schließt bei Klick daneben oder Escape.
 */
export function LanguageSwitcher() {
  const { locale, setLocale, dir } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const menuId = useId()

  // Move focus into the listbox so it can be driven by the keyboard.
  useEffect(() => {
    if (!open) return
    optionRefs.current[order.indexOf(locale)]?.focus()
  }, [open, locale])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // APG listbox keys: Arrow/Home/End move focus, the option buttons activate.
  const onListKeyDown = (event: ReactKeyboardEvent) => {
    const options = optionRefs.current.filter((el): el is HTMLButtonElement => el !== null)
    const index = options.indexOf(document.activeElement as HTMLButtonElement)
    let next = -1
    if (event.key === 'ArrowDown') next = (index + 1) % options.length
    else if (event.key === 'ArrowUp') next = (index - 1 + options.length) % options.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = options.length - 1
    if (next >= 0) {
      event.preventDefault()
      options[next]?.focus()
    }
  }

  return (
    <div ref={rootRef} className="relative print:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={menuId}
        aria-label={menuLabel[locale]}
        className="mfm-pressable inline-flex h-10 items-center gap-2 rounded-xl border border-primary/15 bg-white/70 px-3 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-white"
      >
        <Globe className="h-4 w-4 text-primary" aria-hidden />
        <span>{nativeNames[locale]}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="grid place-items-center"
          aria-hidden
        >
          <ChevronDown className="h-4 w-4 text-ink-muted" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={menuId}
            role="listbox"
            aria-label={menuLabel[locale]}
            onKeyDown={onListKeyDown}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute top-[calc(100%+6px)] z-50 min-w-[11rem] origin-top rounded-2xl border border-parchment-dark bg-white/95 p-1.5 shadow-lg backdrop-blur-md ${
              dir === 'rtl' ? 'left-0' : 'right-0'
            }`}
          >
            {order.map((item, index) => {
              const active = item === locale
              return (
                <li key={item}>
                  <button
                    ref={(el) => { optionRefs.current[index] = el }}
                    type="button"
                    role="option"
                    aria-selected={active}
                    lang={item}
                    dir={item === 'ar' ? 'rtl' : 'ltr'}
                    onClick={() => {
                      setLocale(item)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'text-ink-light hover:bg-parchment hover:text-ink'
                    }`}
                  >
                    <span>{nativeNames[item]}</span>
                    {active && <Check className="h-4 w-4" aria-hidden />}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
