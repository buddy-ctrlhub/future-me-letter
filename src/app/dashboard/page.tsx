'use client'
export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  Clock,
  Copy,
  Edit3,
  Eye,
  FileText,
  Lock,
  LogOut,
  Plus,
  Printer,
  Send,
  Share2,
  Trash2,
} from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { Button } from '@/components/ui/Button'
import { createDemoCapsules, DEV_USER, isDevPreviewMode } from '@/lib/dev-mode'
import { useI18n } from '@/lib/i18n'
import { createClient } from '@/lib/supabase/client'
import { Capsule } from '@/lib/types'
import { formatDate, getCountdownText } from '@/lib/utils'

function Badge({ children, variant = 'default' }: {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'info'
}) {
  const variants = {
    default: 'bg-parchment text-ink-light',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    info: 'bg-primary/10 text-primary border-primary/20',
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${variants[variant]}`}>
      {children}
    </span>
  )
}

function stripContent(content = '') {
  return content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

type CapsuleFilter = 'all' | 'draft' | 'pending' | 'arrived'

export default function DashboardPage() {
  const router = useRouter()
  const { t, locale, dir } = useI18n()
  const [capsules, setCapsules] = useState<Capsule[]>([])
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [filter, setFilter] = useState<CapsuleFilter>('all')
  const supabase = createClient()

  const isCapsuleOpenable = (capsule: Capsule) => {
    return capsule.status === 'sent' || capsule.status === 'delivered' || new Date(capsule.delivery_date) <= new Date()
  }

  const canEditCapsule = (capsule: Capsule) => {
    if (capsule.status === 'draft') return true
    if (capsule.status !== 'scheduled') return false
    // The 10-minute window starts at sealing time, not at the (future)
    // delivery date - otherwise it never closes.
    const sealedAt = new Date(capsule.created_at).getTime()
    return Number.isFinite(sealedAt) && Date.now() - sealedAt <= 10 * 60 * 1000
  }

  const fetchCapsules = useCallback(async (userId: string) => {
    setLoadError(false)
    try {
      const { data, error } = await supabase
        .from('capsules')
        .select('id,user_id,title,content,status,delivery_date,timezone,is_public,share_token,created_at,updated_at,scheduled_at,sent_at,lock_edit_at,lock_delete_at,lock_preview_at,images,audio_urls,has_audio')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setCapsules(data || [])
    } catch {
      // A failed query must not look like "no letters yet".
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        // Dev preview (?test=1) shows demo letters so local tooling can
        // exercise the dashboard without a session; disabled in production.
        if (isDevPreviewMode()) {
          setUser(DEV_USER)
          setCapsules(createDemoCapsules(locale))
          setLoading(false)
          return
        }
        setLoading(false)
        router.push('/auth')
        return
      }

      setUser(session.user)
      if (!localStorage.getItem('mfm-language')) {
        try {
          const { data: profile } = await (supabase.from('profiles') as any)
            .select('preferred_language')
            .eq('id', session.user.id)
            .single()
          if (profile?.preferred_language) localStorage.setItem('mfm-language', profile.preferred_language)
        } catch {
          // Language sync is nice to have; dashboard must still load.
        }
      }
      fetchCapsules(session.user.id)
    }

    checkUser()
  }, [fetchCapsules, locale, router, supabase])

  const stats = useMemo(() => {
    const pending = capsules.filter(c => c.status === 'scheduled' && !isCapsuleOpenable(c)).length
    const arrived = capsules.filter(c => c.status === 'sent' || c.status === 'delivered' || (c.status === 'scheduled' && isCapsuleOpenable(c))).length
    const drafts = capsules.filter(c => c.status === 'draft').length
    return { pending, arrived, drafts }
  }, [capsules])

  const filtered = useMemo(() => capsules.filter((c) => {
    if (filter === 'draft') return c.status === 'draft'
    if (filter === 'pending') return c.status === 'scheduled' && !isCapsuleOpenable(c)
    if (filter === 'arrived') return c.status === 'sent' || c.status === 'delivered' || (c.status === 'scheduled' && isCapsuleOpenable(c))
    return true
  }), [capsules, filter])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('capsules').delete().eq('id', id).eq('user_id', user?.id)
    if (error) {
      setToast(t('dashDeleteError'))
      window.setTimeout(() => setToast(''), 2500)
      return
    }
    setCapsules(prev => prev.filter(c => c.id !== id))
    setDeleteConfirm(null)
    setToast(t('dashDeleted'))
    window.setTimeout(() => setToast(''), 2500)
  }

  const getCapsuleUrl = (capsule: Capsule) => {
    if (typeof window === 'undefined') return ''
    return `${window.location.origin}/capsule/${capsule.id}`
  }

  const copyCapsuleLink = async (capsule: Capsule) => {
    const url = getCapsuleUrl(capsule)
    let copied = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        copied = true
      }
    } catch {
      copied = false
    }
    if (!copied) {
      // Never claim success when the copy failed: try the legacy path, then
      // show the link itself.
      const field = document.createElement('textarea')
      field.value = url
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      try { copied = document.execCommand('copy') } catch { copied = false }
      document.body.removeChild(field)
      if (!copied) window.prompt(t('dashCopyLink'), url)
    }
    if (copied) {
      setToast(t('dashShareCopied') || 'Link kopiert.')
      window.setTimeout(() => setToast(''), 2500)
    }
    setShareOpen(null)
  }

  const handleShareCapsule = async (capsule: Capsule) => {
    const url = getCapsuleUrl(capsule)
    if (navigator.share) {
      try {
        await navigator.share({ title: capsule.title || 'Message Future Me', url })
        setShareOpen(null)
        return
      } catch (err: any) {
        // The user cancelled the share sheet: not an error, do nothing.
        if (err?.name === 'AbortError') return
      }
    }
    await copyCapsuleLink(capsule)
  }

  const handlePrintCapsule = (capsuleId: string) => {
    window.open(`/capsule/${capsuleId}?print=1`, '_blank', 'noopener,noreferrer')
  }

  // Keep the profile language in sync so other devices start in the same language.
  useEffect(() => {
    if (!user?.id) return
    ;(supabase.from('profiles') as any)
      .update({ preferred_language: locale })
      .eq('id', user.id)
      .then(() => {})
  }, [locale, supabase, user?.id])

  // Close the share menu on Escape or a click outside (its wrapper carries the id).
  useEffect(() => {
    if (!shareOpen) return
    const menuId = `share-${shareOpen}`
    const onPointerDown = (event: PointerEvent) => {
      const root = document.getElementById(menuId)
      if (root && !root.contains(event.target as Node)) setShareOpen(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShareOpen(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [shareOpen])

  if (loading) {
    return (
      <div className="min-h-screen" dir={dir} style={{ backgroundColor: 'var(--parchment-light)' }}>
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
          <div className="skeleton mb-6 h-10 w-64 rounded-2xl" />
          <div className="mb-8 grid grid-cols-3 gap-2 sm:gap-4">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
          </div>
          <div className="space-y-4">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-32 rounded-3xl" />)}
          </div>
          <p className="sr-only">{t('dashLoading')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen" dir={dir} style={{ backgroundColor: 'var(--parchment-light)' }}>
      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ borderColor: 'var(--parchment-dark)', backgroundColor: 'rgba(255, 251, 247, 0.95)' }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <BrandLogo size="md" />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <span className="hidden max-w-[220px] truncate text-sm text-ink-light md:block">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout} aria-label={t('authLogout')}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {toast && (
        <div role="status" aria-live="polite" className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full bg-[#34251D] px-4 py-2 text-sm text-white shadow-xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        {loadError && (
          <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{t('dashLoadError')}</span>
            <Button variant="secondary" size="sm" onClick={() => { setLoading(true); if (user?.id) fetchCapsules(user.id) }}>
              {t('dashRetry')}
            </Button>
          </div>
        )}
        <section className="mb-7 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">{t('dashTitleLetters')}</p>
            <h1 className="text-3xl font-bold text-ink sm:text-5xl" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
              {t('dashWillkommen')}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-light sm:text-base">
              {capsules.length === 0 ? t('dashNoCapsules') : t('dashCountSummary', { pending: stats.pending, arrived: stats.arrived })}
            </p>
          </div>
          <Button href="/capsule/new" className="h-12 w-full rounded-2xl px-5 sm:w-auto">
            <Plus className="h-5 w-5" />
            {t('dashNewLetter')}
          </Button>
        </section>

        <section className="mb-8 grid grid-cols-3 gap-2 sm:gap-4">
          {[
            { label: t('dashBalloonDrafts'), count: stats.drafts, icon: FileText },
            { label: t('dashBalloonPending'), count: stats.pending, icon: Clock },
            { label: t('dashBalloonArrived'), count: stats.arrived, icon: Send },
          ].map(stat => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="rounded-2xl border border-[#EDE4D8] bg-[#FFFBF7] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md sm:p-5">
                <Icon className="mb-2 h-5 w-5 text-primary sm:h-6 sm:w-6" />
                <div className="text-2xl font-bold text-ink sm:text-3xl">{stat.count}</div>
                <div className="mt-1 text-[11px] leading-tight text-ink-light sm:text-sm">{stat.label}</div>
              </div>
            )
          })}
        </section>

        <div className="mb-4 flex flex-wrap gap-2">
          {([
            ['all', t('dashAllCapsules')],
            ['draft', t('dashBalloonDrafts')],
            ['pending', t('dashBalloonPending')],
            ['arrived', t('dashBalloonArrived')],
          ] as Array<[CapsuleFilter, string]>).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-[#EDE4D8] bg-white/70 text-ink-light hover:border-primary/30 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {capsules.length > 0 && filtered.length === 0 && (
          <p className="mb-4 text-sm text-ink-light">{t('dashNoFilterMatch')}</p>
        )}

        {capsules.length === 0 ? (
          <section className="rounded-3xl border border-[#EDE4D8] bg-[#FFFBF7] p-8 text-center sm:p-12">
            <Calendar className="mx-auto mb-5 h-12 w-12 text-primary" />
            <h2 className="mb-2 text-3xl font-bold text-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t('dashEmptyTitle')}</h2>
            <p className="mx-auto mb-6 max-w-md text-ink-light">{t('dashEmptyText')}</p>
            <Button href="/capsule/new">{t('dashFirstLetter')}</Button>
          </section>
        ) : (
          <section className="space-y-4">
            {filtered.map(capsule => {
              const openable = isCapsuleOpenable(capsule)
              const editable = canEditCapsule(capsule)
              const body = stripContent(capsule.content)
              return (
                <article
                  key={capsule.id}
                  className={`capsule-card relative rounded-3xl border bg-[#FFFBF7] p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-6 ${
                    openable ? 'border-emerald-300 hover:border-emerald-400' : 'border-[#EDE4D8] hover:border-primary/25'
                  }`}
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        {capsule.status === 'draft' ? (
                          <Badge variant="warning"><FileText className="h-3 w-3" /> {t('dashBadgeDraft')}</Badge>
                        ) : capsule.status === 'failed' ? (
                          <Badge variant="warning"><Send className="h-3 w-3" /> {t('dashBadgeMailFailed')}</Badge>
                        ) : openable ? (
                          <Badge variant="success"><Eye className="h-3 w-3" /> {t('dashBadgeReady')}</Badge>
                        ) : (
                          <Badge variant="info"><Lock className="h-3 w-3" /> {t('dashCapsuleOpen')}{getCountdownText(capsule.delivery_date, locale)}</Badge>
                        )}
                        {/* Der echte Mail-Status, getrennt vom "lesbar"-Zustand */}
                        {(capsule.status === 'sent' || capsule.status === 'delivered') && (
                          <Badge variant="success"><Send className="h-3 w-3" /> {t('dashBadgeMailDelivered')}</Badge>
                        )}
                        {capsule.status === 'scheduled' && openable && (
                          <Badge variant="info"><Send className="h-3 w-3" /> {t('dashBadgeMailPending')}</Badge>
                        )}
                        <span className="text-xs text-ink-light">{formatDate(capsule.delivery_date, locale)} · {capsule.timezone}</span>
                        {editable && capsule.status === 'scheduled' && (
                          <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">{t('dashEditWindow')}</span>
                        )}
                      </div>
                      <h2 className="truncate text-xl font-bold text-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                        {capsule.title || t('dashUntitled')}
                      </h2>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-light">{body || t('dashYourMessage')}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:justify-end">
                      {openable && (
                        <Button href={`/capsule/${capsule.id}`} variant="secondary" size="sm"><Eye className="h-4 w-4" /> {t('dashReadBtn')}</Button>
                      )}
                      {editable && (
                        <Button href={capsule.status === 'draft' ? `/capsule/new?draft=${capsule.id}` : `/capsule/new?edit=${capsule.id}`} variant="ghost" size="sm" aria-label={t('editorEdit')}><Edit3 className="h-4 w-4" /> <span className="hidden sm:inline">{t('editorEdit')}</span></Button>
                      )}
                      <div className="relative" id={`share-${capsule.id}`}>
                        <Button variant="ghost" size="sm" aria-label={t('dashShare')} aria-expanded={shareOpen === capsule.id} aria-haspopup="menu" onClick={() => setShareOpen(shareOpen === capsule.id ? null : capsule.id)}>
                          <Share2 className="h-4 w-4" />
                        </Button>
                        {shareOpen === capsule.id && (
                          <div role="menu" className="absolute right-0 top-10 z-20 w-48 rounded-2xl border border-[#EDE4D8] bg-white p-2 shadow-xl">
                            <button role="menuitem" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-parchment" onClick={() => handleShareCapsule(capsule)}>
                              <Share2 className="h-4 w-4" /> {t('dashShare')}
                            </button>
                            <button role="menuitem" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-parchment" onClick={() => copyCapsuleLink(capsule)}>
                              <Copy className="h-4 w-4" /> {t('dashCopyLink')}
                            </button>
                            <button role="menuitem" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-parchment" onClick={() => handlePrintCapsule(capsule.id)}>
                              <Printer className="h-4 w-4" /> {t('dashPrintPdf')}
                            </button>
                            <p className="px-3 pb-1 pt-2 text-[11px] leading-snug text-ink-light">{t('dashPrintHint')}</p>
                          </div>
                        )}
                      </div>
                      <Button variant="ghost" size="sm" aria-label={t('dashDeleteBtn')} onClick={() => setDeleteConfirm(capsule.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {deleteConfirm === capsule.id && (
                    <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                      <p className="mb-3 text-sm text-red-800">{t('dashDeleteConfirm')}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setDeleteConfirm(null)}>{t('dashCancelBtn')}</Button>
                        <Button size="sm" className="bg-red-700 hover:bg-red-800" onClick={() => handleDelete(capsule.id)}>
                          <Trash2 className="h-4 w-4" /> {t('dashDeleteBtn')}
                        </Button>
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </section>
        )}
      </main>
    </div>
  )
}
