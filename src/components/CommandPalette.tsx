'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Home, KeyRound, LayoutDashboard, PenSquare, Search, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

type Action = {
  id: string
  label: string
  hint: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

export function CommandPalette() {
  const { t } = useI18n()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const actions: Action[] = useMemo(() => [
    { id: 'home', label: t('cmdHome'), hint: t('cmdHomeHint'), href: '/', icon: Home },
    { id: 'auth', label: t('cmdAuth'), hint: t('cmdAuthHint'), href: '/auth', icon: KeyRound },
    { id: 'dashboard', label: t('cmdDashboard'), hint: t('cmdDashboardHint'), href: '/dashboard', icon: LayoutDashboard },
    { id: 'new-capsule', label: t('cmdNewCapsule'), hint: t('cmdNewCapsuleHint'), href: '/capsule/new', icon: PenSquare },
  ], [t])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return actions
    return actions.filter((item) => {
      return item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    })
  }, [query, actions])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
      if (isCmdK) {
        event.preventDefault()
        setOpen((prev) => !prev)
      }

      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const goTo = (href: string) => {
    setOpen(false)
    setQuery('')
    router.push(href)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[90] bg-black/35 backdrop-blur-sm p-4 sm:p-8">
      <div className="max-w-2xl mx-auto rounded-2xl border border-white/40 bg-white/95 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-parchment-dark px-4 py-3">
          <Search className="w-4 h-4 text-ink-light" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('cmdSearch')}
            className="w-full bg-transparent outline-none text-sm text-ink placeholder:text-ink-muted"
          />
          <button
            type="button"
            aria-label={t('cmdClose')}
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 hover:bg-parchment"
          >
            <X className="w-4 h-4 text-ink-light" />
          </button>
        </div>

        <div className="p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-7 text-sm text-ink-light text-center">{t('cmdNoResults')}</p>
          ) : (
            <div className="space-y-1">
              {filtered.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(item.href)}
                    className="w-full text-left rounded-xl px-3 py-3 hover:bg-parchment-light transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-ink">{item.label}</p>
                        <p className="text-xs text-ink-light">{item.hint}</p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
