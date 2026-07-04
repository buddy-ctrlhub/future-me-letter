'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useRef, useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Feather, Mail, ArrowRight, Lock, Clock, CheckCircle2, X, Mic, Image as ImageIcon, Upload, Video, Type, Eye, Star } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Modal, useDismiss, useScrollLock } from '@/components/ui/overlay'
import { BrandLogo } from '@/components/BrandLogo'
import VoiceMemoRecorder from '@/components/VoiceMemoRecorder'
import { TimeKeyRitual } from '@/components/ritual/TimeKeyRitual'
import { DEV_USER, isDevPreviewMode } from '@/lib/dev-mode'

import { useI18n } from '@/lib/i18n'

export function CapsuleEditorContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const draftId = searchParams.get('draft')
  const { t, dir, locale } = useI18n()
  
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [deliveryTime, setDeliveryTime] = useState('09:00')
  const [isSealing, setIsSealing] = useState(false)
  const [showSealingRitual, setShowSealingRitual] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [error, setError] = useState('')
  const [user, setUser] = useState<any>(null)
  const [showVoiceMemo, setShowVoiceMemo] = useState(false)
  const [voiceMemos, setVoiceMemos] = useState<{ blob: Blob; name: string; url?: string }[]>([])
  const [mediaFiles, setMediaFiles] = useState<{ file: File; preview: string; uploading?: boolean; url?: string; type: 'image' | 'video' }[]>([])
  const [selectedMood, setSelectedMood] = useState<string>('')
  const [fontStyle, setFontStyle] = useState<'normal' | 'handwritten' | 'formal'>('handwritten')
  const [loadingDraft, setLoadingDraft] = useState(!!draftId)
  const [savingDraft, setSavingDraft] = useState(false)
  const [showFontPicker, setShowFontPicker] = useState(false)
  const [showMoodPicker, setShowMoodPicker] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  // Guest flow: write first, connect an email only at sealing time.
  const [showGuestEmail, setShowGuestEmail] = useState(false)
  const [guestEmail, setGuestEmail] = useState('')
  const [guestSending, setGuestSending] = useState(false)
  const [guestSent, setGuestSent] = useState(false)
  const [guestError, setGuestError] = useState('')
  const [restoredNotice, setRestoredNotice] = useState(false)
  const [showOptionalTools, setShowOptionalTools] = useState(true)
  const [calendarMonth, setCalendarMonth] = useState(() => new Date())
  const dateSectionRef = useRef<HTMLElement | null>(null)
  const sealSectionRef = useRef<HTMLDivElement | null>(null)
  const moodPickerRef = useRef<HTMLDivElement | null>(null)
  const fontPickerRef = useRef<HTMLDivElement | null>(null)
  const guidedToDateRef = useRef(false)
  const guidedToSealRef = useRef(false)
  
  const supabase = createClient()

  // Dropdowns close on Escape and on any press outside their panel.
  useDismiss({ open: showMoodPicker, onClose: () => setShowMoodPicker(false), insideRef: moodPickerRef })
  useDismiss({ open: showFontPicker, onClose: () => setShowFontPicker(false), insideRef: fontPickerRef })
  // The full-screen sealing ritual blocks the page behind it.
  useScrollLock(showSealingRitual)

  const moods = [
    { emoji: '😊', label: t('moodHappy'), color: '#10B981' },
    { emoji: '😌', label: t('moodCalm'), color: '#3B82F6' },
    { emoji: '😢', label: t('moodSad'), color: '#6366F1' },
    { emoji: '😤', label: t('moodFrustrated'), color: '#EF4444' },
    { emoji: '🤔', label: t('moodThoughtful'), color: '#8B5CF6' },
    { emoji: '🥰', label: t('moodLoved'), color: '#EC4899' },
    { emoji: '💪', label: t('moodStrong'), color: '#F59E0B' },
    { emoji: '🌟', label: t('moodHopeful'), color: '#14B8A6' },
    { emoji: '😰', label: t('moodAnxious'), color: '#64748B' },
    { emoji: '🎉', label: t('moodExcited'), color: '#F97316' },
  ]
  
  const fontStyles = [
    { id: 'handwritten', label: t('fontHandwritten'), font: "'Cormorant Garamond', Georgia, serif", preview: t('fontHandwrittenPreview') },
    { id: 'formal', label: t('fontModern'), font: "'Inter', sans-serif", preview: t('fontModernPreview') },
    { id: 'typewriter', label: t('fontTypewriter'), font: "'Courier New', monospace", preview: t('fontTypewriterPreview') },
  ]

  // Date helpers
  function formatDisplayDate(date: Date): string {
    const y = date.getFullYear()
    const m = (date.getMonth() + 1).toString().padStart(2, '0')
    const d = date.getDate().toString().padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  function formatLongDate(date: Date): string {
    const intlLocale = locale === 'ar' ? 'ar' : locale === 'en' ? 'en-US' : 'de-DE'
    return new Intl.DateTimeFormat(intlLocale, { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
  }

  function formatMonthTitle(date: Date): string {
    const intlLocale = locale === 'ar' ? 'ar' : locale === 'en' ? 'en-US' : 'de-DE'
    return new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' }).format(date)
  }

  function getWeekdayLabels() {
    if (locale === 'ar') return ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح']
    if (locale === 'en') return ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
    return ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
  }

  function getCalendarDays(monthDate: Date) {
    const year = monthDate.getFullYear()
    const month = monthDate.getMonth()
    const first = new Date(year, month, 1)
    const firstMondayIndex = (first.getDay() + 6) % 7
    const start = new Date(year, month, 1 - firstMondayIndex)

    return Array.from({ length: 42 }, (_, index) => {
      const day = new Date(start)
      day.setDate(start.getDate() + index)
      return day
    })
  }

  function chooseDeliveryDate(value: string) {
    setDeliveryDate(value)
    const selected = new Date(`${value}T12:00:00`)
    if (!Number.isNaN(selected.getTime())) {
      setCalendarMonth(new Date(selected.getFullYear(), selected.getMonth(), 1))
    }
    setTimeout(() => sealSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 180)
  }

  function shiftCalendarMonth(delta: number) {
    setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1))
  }

  function isValidTime(time: string): boolean {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  }

  function getSafeDeliveryTime(time = deliveryTime): string {
    return isValidTime(time) ? time : '09:00'
  }

  function getDeliveryDateTime(dateStr = deliveryDate, timeStr = deliveryTime): Date | null {
    if (!dateStr) return null
    const date = new Date(`${dateStr}T${getSafeDeliveryTime(timeStr)}`)
    return Number.isNaN(date.getTime()) ? null : date
  }

  function normalizeTimeInput(value: string) {
    const cleaned = value.replace(/[^\d:]/g, '').slice(0, 5)
    setDeliveryTime(cleaned)
  }

  function safeFormatDeliveryDate(dateStr: string, timeStr: string): string {
    if (!dateStr || !timeStr || /^[:\s]*$/.test(timeStr)) return ''
    try {
      const date = getDeliveryDateTime(dateStr, timeStr)
      if (!date) return ''
      return formatLongDate(date)
    } catch {
      return ''
    }
  }

  function addDaysToDate(date: Date, days: number) {
    const result = new Date(date)
    result.setDate(result.getDate() + days)
    return result
  }

  function addWeeksToDate(date: Date, weeks: number) {
    return addDaysToDate(date, weeks * 7)
  }

  function addMonthsToDate(date: Date, months: number) {
    const result = new Date(date)
    result.setMonth(result.getMonth() + months)
    return result
  }

  function addYearsToDate(date: Date, years: number) {
    const result = new Date(date)
    result.setFullYear(result.getFullYear() + years)
    return result
  }

  // Load draft if exists
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user

      if (!user) {
        // Dev preview (?test=1) lets local tooling exercise the editor
        // without a Supabase session; disabled in production builds.
        if (isDevPreviewMode(searchParams)) {
          setUser(DEV_USER)
          return
        }
        // Guests write first — the email is asked for at sealing time.
        setUser(null)
        return
      }

      setUser(user)

      if (draftId) {
        const { data, error } = await (supabase
          .from('capsules') as any)
          .select('*')
          .eq('id', draftId)
          .eq('user_id', user.id)
          .single()
        
        if (data) {
          const d = data as any
          setTitle(d.title || '')
          setContent(d.content || '')
          if (d.delivery_date) {
            const date = new Date(d.delivery_date)
            setDeliveryDate(formatDisplayDate(date))
            setDeliveryTime(date.toTimeString().slice(0, 5))
            setCalendarMonth(new Date(date.getFullYear(), date.getMonth(), 1))
          }
        }
        setLoadingDraft(false)
      }
    }
    
    checkUser()
  }, [supabase, router, draftId, searchParams])

  // ── Local draft (guest flow) ──────────────────────────────────────────
  // Guests write without an account; the letter lives in localStorage until
  // it is sealed. After the magic-link round trip (?restore=1) it is put
  // back so the user can finish sealing with one tap.
  const LOCAL_DRAFT_KEY = 'mfm-letter-draft'

  useEffect(() => {
    if (draftId) return
    try {
      const raw = localStorage.getItem(LOCAL_DRAFT_KEY)
      if (!raw) return
      const draft = JSON.parse(raw)
      if (draft.title) setTitle(draft.title)
      if (draft.content) setContent(draft.content)
      if (draft.deliveryDate) {
        setDeliveryDate(draft.deliveryDate)
        const selected = new Date(`${draft.deliveryDate}T12:00:00`)
        if (!Number.isNaN(selected.getTime())) {
          setCalendarMonth(new Date(selected.getFullYear(), selected.getMonth(), 1))
        }
      }
      if (draft.deliveryTime) setDeliveryTime(draft.deliveryTime)
      if (draft.selectedMood) setSelectedMood(draft.selectedMood)
      if (draft.fontStyle) setFontStyle(draft.fontStyle)
      if (searchParams.get('restore') === '1') setRestoredNotice(true)
    } catch {
      // A malformed draft must never block writing a new letter.
    }
    // Restore exactly once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (draftId) return
    const timer = window.setTimeout(() => {
      try {
        if (!content.trim() && !title.trim()) {
          localStorage.removeItem(LOCAL_DRAFT_KEY)
          return
        }
        localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify({
          title, content, deliveryDate, deliveryTime, selectedMood, fontStyle,
        }))
      } catch {
        // Quota errors etc. — writing continues, persistence is best-effort.
      }
    }, 400)
    return () => window.clearTimeout(timer)
  }, [title, content, deliveryDate, deliveryTime, selectedMood, fontStyle, draftId])

  useEffect(() => {
    if (guidedToDateRef.current || !content.trim() || deliveryDate) return

    const timer = window.setTimeout(() => {
      if (content.trim().length >= 40 && dateSectionRef.current) {
        guidedToDateRef.current = true
        dateSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 700)

    return () => window.clearTimeout(timer)
  }, [content, deliveryDate])

  useEffect(() => {
    if (guidedToSealRef.current || !deliveryDate || !content.trim()) return

    guidedToSealRef.current = true
    window.setTimeout(() => {
      sealSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }, 350)
  }, [content, deliveryDate])

  // Auto-save draft
  const saveDraft = async () => {
    if (!user) return null

    setSavingDraft(true)
    try {
      // Default delivery date: +1 week from now (required field)
      const defaultDeliveryDate = getDeliveryDateTime() || addWeeksToDate(new Date(), 1)

      const capsuleData = {
        user_id: user.id,
        title: title || t('editorUntitledLetter'),
        content,
        status: 'draft',
        delivery_date: defaultDeliveryDate.toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        is_public: false,
        // Required lock columns - use reasonable defaults for drafts
        lock_edit_at: addWeeksToDate(new Date(), 1).toISOString(),
        lock_delete_at: new Date(8640000000000000).toISOString(),
        lock_preview_at: addMonthsToDate(new Date(), 6).toISOString(),
        updated_at: new Date().toISOString(),
      }

        if (draftId) {
          const { data, error } = await (supabase
            .from('capsules') as any)
            .update(capsuleData)
            .eq('id', draftId)
            .select()
            .single()

        if (error) throw error
        return data
      } else {
          const { data, error } = await (supabase
            .from('capsules') as any)
            .insert([{ ...capsuleData, created_at: new Date().toISOString(), scheduled_at: new Date().toISOString() }])
            .select()
            .single()

        if (error) throw error

        // Update URL with draft ID
        window.history.replaceState(null, '', `/capsule/new?draft=${data.id}`)
        return data
      }
    } catch (err) {
      console.error('Error saving draft:', err)
      return null
    } finally {
      setSavingDraft(false)
    }
  }

  const prepareSealRitual = () => {
    if (!content.trim()) {
      setError(t('editorNeedMessage'))
      return
    }

    if (!deliveryDate) {
      setError(t('editorNeedDate'))
      return
    }

    const deliveryDateTime = getDeliveryDateTime()
    if (!deliveryDateTime || deliveryDateTime <= new Date()) {
      setError(t('editorNeedFuture'))
      return
    }

    setError('')
    setShowSealingRitual(true)
  }

  // Send the guest's letter address: a magic link that brings them straight
  // back here (?restore=1) to finish sealing with their account attached.
  const sendGuestLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setGuestError('')

    const trimmed = guestEmail.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setGuestError(t('authErrorEmail'))
      return
    }

    setGuestSending(true)
    try {
      const res = await fetch('/api/auth/send-magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, language: locale, next: '/capsule/new?restore=1' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('authSendError'))
      setGuestSent(true)
    } catch (err: any) {
      setGuestError(err.message || t('authSendError'))
    } finally {
      setGuestSending(false)
    }
  }

  // Seal capsule
  const sealCapsule = async () => {
    if (!user) {
      setShowGuestEmail(true)
      return
    }

    if (!content.trim()) {
      setError(t('editorNeedMessage'))
      return
    }
    
    if (!deliveryDate) {
      setError(t('editorNeedDate'))
      return
    }

    const deliveryDateTime = getDeliveryDateTime()
    if (!deliveryDateTime || deliveryDateTime <= new Date()) {
      setError(t('editorNeedFuture'))
      return
    }

    setIsSealing(true)
    setError('')

    try {
      let mediaUrls: string[] = []
      let audioUrls: string[] = []
      
      // Save draft first to get capsule ID
      const capsule = await saveDraft()
      
      if (!capsule) {
        throw new Error(t('editorDraftSaveError'))
      }


      
      // Upload images after we have the capsule ID
      if (mediaFiles.length > 0) {
        mediaUrls = await uploadMedia(capsule.id)
      }

      // Upload voice memos after we have the capsule ID
      if (voiceMemos.length > 0) {
        audioUrls = await uploadVoiceMemos(capsule.id)
      }

      // Update to scheduled with media URLs
      const { error: updateError } = await (supabase
        .from('capsules') as any)
        .update({
          status: 'scheduled',
          delivery_date: deliveryDateTime.toISOString(),
          scheduled_at: new Date().toISOString(),
          lock_edit_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
          lock_delete_at: new Date(8640000000000000).toISOString(),
          images: mediaUrls.length > 0 ? JSON.stringify(mediaUrls) : null,
          audio_urls: audioUrls.length > 0 ? JSON.stringify(audioUrls) : null,
        })
        .eq('id', (capsule as any).id)

      if (updateError) throw updateError

      // The letter is safely sealed on the server — the local copy is done.
      try { localStorage.removeItem(LOCAL_DRAFT_KEY) } catch {}
      setShowSuccess(true)
    } catch (err: any) {
      setError(err.message || t('editorSealError'))
    } finally {
      setIsSealing(false)
    }
  }

  // Voice memo handlers
  const handleVoiceMemoSave = (blob: Blob, name: string) => {
    setVoiceMemos(prev => [...prev, { blob, name }])
  }

  // Upload media files to Supabase Storage
  const uploadMedia = async (capsuleId: string): Promise<string[]> => {
    const uploadedUrls: string[] = []
    
    for (const media of mediaFiles) {
      const ext = media.file.name.split('.').pop() || 'jpg'
      const fileName = `${capsuleId}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${ext}`
      
      const { data, error } = await supabase.storage
        .from('capsule-media')
        .upload(fileName, media.file, {
          cacheControl: '3600',
          upsert: false
        })
      
      if (error) {
        console.error('Upload error:', error)
        continue
      }
      
      const { data: urlData } = supabase.storage
        .from('capsule-media')
        .getPublicUrl(fileName)
      
      uploadedUrls.push(urlData.publicUrl)
    }
    
    return uploadedUrls
  }

  // Upload voice memos to Supabase Storage
  const uploadVoiceMemos = async (capsuleId: string): Promise<string[]> => {
    const uploadedUrls: string[] = []
    
    for (const memo of voiceMemos) {
      const fileName = `${capsuleId}/audio-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.webm`
      
      const { data, error } = await supabase.storage
        .from('capsule-media')
        .upload(fileName, memo.blob, {
          cacheControl: '3600',
          upsert: false
        })
      
      if (error) {
        console.error('Audio upload error:', error)
        continue
      }
      
      const { data: urlData } = supabase.storage
        .from('capsule-media')
        .getPublicUrl(fileName)
      
      uploadedUrls.push(urlData.publicUrl)
    }
    
    return uploadedUrls
  }

  if (loadingDraft) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FDF8F3' }}>
        <div className="text-center">
          <div className="w-12 h-12 border-4 rounded-full animate-spin mx-auto mb-4" style={{ borderColor: '#F5EDE4', borderTopColor: '#722F37' }} />
          <p style={{ color: '#6B5B4F' }}>{t('editorLoading')}</p>
        </div>
      </div>
    )
  }

  const hasMessage = content.trim().length > 0
  const hasDeliveryDate = Boolean(deliveryDate)
  const hasPersonalDetail = Boolean(title.trim() || selectedMood || voiceMemos.length > 0 || mediaFiles.length > 0)
  const completionSteps = [
    { label: t('editorStepWrite'), done: hasMessage },
    { label: t('editorStepDate'), done: hasDeliveryDate },
    { label: t('editorStepSeal'), done: hasMessage && hasDeliveryDate },
  ]
  const completionPercent = Math.round((completionSteps.filter(step => step.done).length / completionSteps.length) * 100)

  return (
    <div className="mfm-page min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b backdrop-blur-md" style={{ background: 'rgba(255, 251, 247, 0.9)', borderColor: '#EDE4D8' }}>
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-2" style={{ color: '#6B5B4F' }}>
            <ArrowRight className={`w-5 h-5 rotate-180 ${dir === 'rtl' ? 'rtl-flip' : ''}`} />
            <span className="text-sm">{t('editorBack')}</span>
          </Link>
          <BrandLogo size="sm" showText={false} />
          {user ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={saveDraft}
              disabled={savingDraft}
            >
              {savingDraft ? t('editorSaving') : t('editorSaveDraft')}
            </Button>
          ) : (
            <span className="w-20" aria-hidden />
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 pb-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {/* Hero */}
          <div className="mfm-surface-strong rounded-[30px] p-7 sm:p-9 mb-8 text-center relative overflow-hidden">
            <div className="absolute left-[-5rem] top-[-6rem] h-48 w-48 rounded-full bg-gold/20 blur-3xl" />
            <div className="relative">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)' }}>
              <Feather className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-ink">
              {draftId ? t('editorSaveDraft') : t('editorTitle')}
            </h1>
            <p className="text-base sm:text-lg max-w-2xl mx-auto text-ink-light">
              {t('editorIntro')}
            </p>
            <div className="mt-7 max-w-xl mx-auto">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-2">
                {completionSteps.map(step => (
                  <span key={step.label} className={step.done ? 'text-primary' : ''}>
                    {step.label}
                  </span>
                ))}
              </div>
              <div className="h-2 rounded-full bg-parchment overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${completionPercent}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>
            </div>
            </div>
          </div>

          {/* Restored after magic-link round trip */}
          <AnimatePresence>
            {restoredNotice && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: '#059669' }} />
                <p className="text-sm" style={{ color: '#065F46' }}>{t('guestDraftRestored')}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 p-4 rounded-xl"
                style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}
              >
                <p className="text-sm" style={{ color: '#DC2626' }}>{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <div className="space-y-6">
            <section ref={dateSectionRef} className="mfm-surface-strong rounded-[28px] p-5 sm:p-6">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center font-bold shrink-0">1</div>
                <div>
              <h2 className="text-2xl font-semibold text-ink">{t('editorWriteTitle')}</h2>
              <p className="text-sm text-ink-light">{t('editorWriteText')}</p>
                </div>
              </div>
            {/* Title */}
            <Input
              id="letter-title"
              data-testid="letter-title"
              label={t('editorSubject')}
              placeholder={t('editorSubjectPlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            {/* Content */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium" style={{ color: '#4A3428' }}>
                  {t('editorMessage')}
                </label>
                <div className="flex items-center gap-1">
                  {/* Mood Button */}
                  <button
                    data-dismiss-ignore
                    aria-expanded={showMoodPicker}
                    onClick={() => setShowMoodPicker(!showMoodPicker)}
                    className="p-2 rounded-lg transition-all hover:bg-gray-100"
                    title={t('editorMoodToggle')}
                  >
                    {selectedMood ? (
                      <span className="text-xl">{moods.find(m => m.emoji === selectedMood)?.emoji}</span>
                    ) : (
                      <Star className="w-5 h-5" style={{ color: '#722F37' }} />
                    )}
                  </button>
                  
                  {/* Font Button */}
                  <button
                    data-dismiss-ignore
                    aria-expanded={showFontPicker}
                    onClick={() => setShowFontPicker(!showFontPicker)}
                    className="p-2 rounded-lg transition-all hover:bg-gray-100"
                    title={t('editorFontToggle')}
                  >
                    <Type className="w-5 h-5" style={{ color: '#722F37' }} />
                  </button>

                  {/* AI Assistant */}
                  <AIAssistButton content={content} setContent={setContent} />
                </div>
              </div>
              
              {/* Mood Picker Dropdown */}
              {showMoodPicker && (
                <div ref={moodPickerRef} className="mb-3 p-3 rounded-xl" style={{ background: '#FFFBF7', border: '1px solid #EDE4D8' }}>
                  <p className="text-xs mb-2" style={{ color: '#6B5B4F' }}>{t('editorMoodQuestion')}</p>
                  <div className="flex flex-wrap gap-2">
                    {moods.map((mood) => (
                      <button
                        key={mood.emoji}
                        onClick={() => {
                          setSelectedMood(mood.emoji)
                          setShowMoodPicker(false)
                        }}
                        className="px-3 py-2 rounded-lg text-lg transition-all hover:scale-110"
                        style={{ 
                          background: selectedMood === mood.emoji ? mood.color + '20' : '#F5EDE4',
                          border: selectedMood === mood.emoji ? `2px solid ${mood.color}` : '2px solid transparent'
                        }}
                        title={mood.label}
                      >
                        {mood.emoji}
                      </button>
                    ))}
                  </div>
                  {selectedMood && (
                    <button
                      onClick={() => setSelectedMood('')}
                      className="mt-2 text-xs underline"
                      style={{ color: '#6B5B4F' }}
                    >
                      {t('editorMoodClear')}
                    </button>
                  )}
                </div>
              )}
              
              {/* Font Picker Dropdown */}
              {showFontPicker && (
                <div ref={fontPickerRef} className="mb-3 p-3 rounded-xl" style={{ background: '#FFFBF7', border: '1px solid #EDE4D8' }}>
                  <p className="text-xs mb-2" style={{ color: '#6B5B4F' }}>{t('editorFontToggle')}</p>
                  <div className="space-y-2">
                    {fontStyles.map((font) => (
                      <button
                        key={font.id}
                        onClick={() => {
                          setFontStyle(font.id as any)
                          setShowFontPicker(false)
                        }}
                        className="w-full text-left p-3 rounded-lg transition-all"
                        style={{ 
                          background: fontStyle === font.id ? '#722F37' : '#F5EDE4',
                          color: fontStyle === font.id ? '#fff' : '#4A3428'
                        }}
                      >
                        <div className="font-medium" style={{ fontFamily: font.font }}>{font.label}</div>
                        <div className="text-xs opacity-70">{font.preview}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="relative">
                <textarea
                  data-testid="letter-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={t('editorMessagePlaceholder')}
                  rows={12}
                  className="w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none resize-none"
                  style={{
                    background: '#FFFBF7',
                    borderColor: '#EDE4D8',
                    color: '#4A3428',
                    fontFamily: fontStyles.find(f => f.id === fontStyle)?.font,
                    fontSize: '18px',
                    lineHeight: '1.8'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#722F37'}
                  onBlur={(e) => e.target.style.borderColor = '#EDE4D8'}
                  readOnly={isSealing}
                />
              </div>
              <p className="mt-1 text-xs" style={{ color: '#6B5B4F' }}>
                {t('editorCharacterCount', { count: content.length })}
                {selectedMood && (
                  <span className="ml-2">
                    • <span className="mr-1">{selectedMood}</span>
                    {moods.find(m => m.emoji === selectedMood)?.label}
                  </span>
                )}
              </p>
            </div>
            </section>

            <section className="mfm-surface-strong rounded-[28px] p-5 sm:p-6">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center font-bold shrink-0">2</div>
                <div>
                  <h2 className="text-2xl font-semibold text-ink">{t('editorDateTitle')}</h2>
                  <p className="text-sm text-ink-light">{t('editorDateText')}</p>
                </div>
              </div>

              {/* Visual timeline preset cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {[
                  { label: t('quickWeek'), days: 7, mark: '7d' },
                  { label: t('quickMonth'), days: 30, mark: '1m' },
                  { label: t('quickThreeMonths'), days: 90, mark: '3m' },
                  { label: t('quickSixMonths'), days: 180, mark: '6m' },
                  { label: t('quickYear'), days: 365, mark: '1y' },
                  { label: t('quickFiveYears'), days: 365 * 5, mark: '5y' },
                ].map(({ label, days, mark }) => {
                  const future = formatDisplayDate(addDaysToDate(new Date(), days))
                  const isActive = deliveryDate === future
                  return (
                    <motion.button
                      key={label}
                      onClick={() => {
                        chooseDeliveryDate(future)
                      }}
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      className="relative rounded-2xl p-4 text-left transition-all border-2"
                      style={{
                        background: isActive ? '#FFFBF7' : '#F6F1E8',
                        borderColor: isActive ? '#722F37' : 'transparent',
                      }}
                    >
                      <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-[#2F241C] px-2 text-xs font-bold uppercase text-[#F8EEDB]">{mark}</span>
                      <p className="text-sm font-semibold mt-1" style={{ color: '#4A3428' }}>{label}</p>
                      <p className="text-xs" style={{ color: '#6B5B4F' }}>{future}</p>
                    </motion.button>
                  )
                })}
              </div>

              {/* Exact date/time precision */}
              <div className="rounded-2xl border p-4" style={{ background: '#FFFBF7', borderColor: '#E7D8C1' }}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8B7355' }}>{t('editorReturnMoment')}</p>
                    <p className="text-lg font-semibold" style={{ color: '#4A3428' }}>
                      {deliveryDate
                        ? t('editorDeliveryPreviewLine', {
                            date: safeFormatDeliveryDate(deliveryDate, deliveryTime),
                            time: getSafeDeliveryTime(),
                          })
                        : t('editorReturnMomentEmpty')}
                    </p>
                  </div>
                  <Clock className="h-5 w-5 shrink-0" style={{ color: '#722F37' }} />
                </div>
                <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                  <div className="rounded-2xl border p-4" style={{ background: '#FDF8F3', borderColor: '#E7D8C1' }}>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => shiftCalendarMonth(-1)}
                        className="grid h-9 w-9 place-items-center rounded-full border text-lg transition hover:bg-white"
                        style={{ borderColor: '#E7D8C1', color: '#4A3428' }}
                        aria-label="Previous month"
                      >
                        {dir === 'rtl' ? '›' : '‹'}
                      </button>
                      <div className="text-center">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8B7355' }}>{t('editorPreciseDate')}</p>
                        <p className="font-serif text-xl font-semibold capitalize" style={{ color: '#2F241C' }}>
                          {formatMonthTitle(calendarMonth)}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="calendar-next-month"
                        onClick={() => shiftCalendarMonth(1)}
                        className="grid h-9 w-9 place-items-center rounded-full border text-lg transition hover:bg-white"
                        style={{ borderColor: '#E7D8C1', color: '#4A3428' }}
                        aria-label="Next month"
                      >
                        {dir === 'rtl' ? '‹' : '›'}
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-wide" style={{ color: '#8B7355' }}>
                      {getWeekdayLabels().map((day) => (
                        <span key={day} className="py-1">{day}</span>
                      ))}
                    </div>

                    <div className="mt-2 grid grid-cols-7 gap-1">
                      {getCalendarDays(calendarMonth).map((day) => {
                        const value = formatDisplayDate(day)
                        const today = new Date()
                        today.setHours(0, 0, 0, 0)
                        const isPast = day < today
                        const isCurrentMonth = day.getMonth() === calendarMonth.getMonth()
                        const isSelected = value === deliveryDate

                        return (
                          <button
                            key={value}
                            type="button"
                            data-testid="calendar-day"
                            disabled={isPast}
                            onClick={() => chooseDeliveryDate(value)}
                            className="aspect-square rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-30"
                            style={{
                              background: isSelected ? '#722F37' : isCurrentMonth ? '#FFFBF7' : 'transparent',
                              color: isSelected ? '#FFFFFF' : isCurrentMonth ? '#4A3428' : '#A08B72',
                              border: isSelected ? '1px solid #722F37' : '1px solid transparent',
                            }}
                          >
                            {day.getDate()}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border p-4" style={{ background: '#FDF8F3', borderColor: '#E7D8C1' }}>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8B7355' }}>
                      {t('editorTimeLabel')}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed" style={{ color: '#6B5B4F' }}>
                      {t('editorTimeTender')}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {['09:00', '12:00', '18:00', '23:00'].map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setDeliveryTime(time)}
                          className="rounded-xl border px-3 py-3 text-sm font-semibold transition"
                          style={{
                            background: deliveryTime === time ? '#722F37' : '#FFFBF7',
                            borderColor: deliveryTime === time ? '#722F37' : '#E7D8C1',
                            color: deliveryTime === time ? '#FFFFFF' : '#4A3428',
                          }}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                    <label className="mt-4 block text-xs font-semibold uppercase tracking-wider" style={{ color: '#8B7355' }}>
                      {t('editorCustomTime')}
                    </label>
                    <div className="mt-2 flex items-center gap-3 rounded-xl border bg-white px-4 py-3" style={{ borderColor: '#E7D8C1' }}>
                      <input
                        inputMode="numeric"
                        value={deliveryTime}
                        onChange={(e) => normalizeTimeInput(e.target.value)}
                        onBlur={() => {
                          if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(deliveryTime)) setDeliveryTime('09:00')
                        }}
                        placeholder="09:00"
                        className="w-full bg-transparent text-lg font-semibold outline-none"
                        style={{ color: '#4A3428' }}
                      />
                      <Clock className="h-5 w-5 shrink-0" style={{ color: '#722F37' }} />
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-2 text-xs" style={{ color: '#8B7355' }}>
                ⋆ {t('editorDeliveryTime', { time: getSafeDeliveryTime() })}
              </p>

              {/* Preview */}
              {deliveryDate && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-5 p-4 rounded-xl overflow-hidden"
                  style={{ background: 'linear-gradient(135deg, rgba(114, 47, 55, 0.05) 0%, rgba(139, 58, 68, 0.05) 100%)', border: '1px solid rgba(114, 47, 55, 0.1)' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: '#722F37' }}>
                      <Clock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: '#4A3428' }}>
                        {t('editorDeliveryPreview')}
                      </p>
                      <p className="text-base font-semibold" style={{ color: '#722F37' }}>
                        {t('editorDeliveryPreviewLine', {
                          date: safeFormatDeliveryDate(deliveryDate, deliveryTime),
                          time: getSafeDeliveryTime(),
                        })}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </section>

            <section className="mfm-surface-strong rounded-[28px] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center font-bold shrink-0">3</div>
                  <div>
                    <h2 className="text-2xl font-semibold text-ink">{t('editorMemoryTitle')}</h2>
                    <p className="text-sm text-ink-light">{t('editorMemoryText')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOptionalTools(!showOptionalTools)}
                  className="mfm-pressable rounded-xl border border-parchment-dark px-4 py-2 text-sm font-semibold text-primary bg-white/50"
                >
                  {showOptionalTools || hasPersonalDetail ? t('editorEdit') : t('editorOptional')}
                </button>
              </div>

              {(showOptionalTools || hasPersonalDetail) && (
                <div className="mt-6 space-y-6">
                  {/* Voice Memos */}
                  {voiceMemos.length > 0 && (
                    <div className="space-y-2">
                      <label className="block text-sm font-medium" style={{ color: '#4A3428' }}>
                        {t('editorMemoryCount', { count: voiceMemos.length })}
                      </label>
                      <div className="space-y-2">
                        {voiceMemos.map((memo, i) => (
                          <div key={i} className="flex items-center justify-between p-3 rounded-xl" style={{ background: '#F5EDE4' }}>
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: '#722F37' }}>
                                <Mic className="w-5 h-5 text-white" />
                              </div>
                              <span className="text-sm" style={{ color: '#4A3428' }}>{memo.name}</span>
                            </div>
                            <button onClick={() => setVoiceMemos(prev => prev.filter((_, idx) => idx !== i))}>
                              <X className="w-5 h-5" style={{ color: '#6B5B4F' }} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Voice Memo Button */}
                  <button
                    data-testid="voice-memo-open"
                    onClick={() => setShowVoiceMemo(true)}
                    className="mfm-pressable w-full py-4 rounded-xl border-2 border-dashed flex items-center justify-center gap-3 transition-all hover:scale-[1.01]"
                    style={{ borderColor: '#EDE4D8', background: '#FFFBF7' }}
                  >
                    <Mic className="w-5 h-5" style={{ color: '#722F37' }} />
                    <span className="font-medium" style={{ color: '#722F37' }}>{t('editorVoice')}</span>
                  </button>

            {/* Image Upload */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#4A3428' }}>
                {t('editorMedia')}
              </label>
              <input
                data-testid="media-upload"
                type="file"
                id="media-upload"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = Array.from(e.target.files || [])
                  if (files.length === 0) return
                  
                  const newFiles = files.map(file => ({
                    file,
                    preview: URL.createObjectURL(file),
                    type: file.type.startsWith('video') ? 'video' as const : 'image' as const
                  }))
                  setMediaFiles(prev => [...prev, ...newFiles])
                  e.target.value = ''
                }}
              />
              <label
                htmlFor="media-upload"
                className="w-full py-4 rounded-xl border-2 border-dashed flex items-center justify-center gap-3 transition-all hover:scale-[1.01] cursor-pointer"
                style={{ borderColor: '#EDE4D8', background: '#FFFBF7' }}
              >
                <Upload className="w-5 h-5" style={{ color: '#722F37' }} />
                <span className="font-medium" style={{ color: '#722F37' }}>{t('editorUpload')}</span>
              </label>
              {mediaFiles.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {mediaFiles.map((media, i) => (
                    <div key={i} data-testid="media-preview" className="relative aspect-square rounded-xl overflow-hidden" style={{ background: '#F5EDE4' }}>
                      {media.type === 'video' ? (
                        <video src={media.preview} className="w-full h-full object-cover" />
                      ) : (
                        <img src={media.preview} alt="" className="w-full h-full object-cover" />
                      )}
                      {media.type === 'video' && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Video className="w-8 h-8 text-white" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }} />
                        </div>
                      )}
                      <button
                        onClick={() => {
                          URL.revokeObjectURL(media.preview)
                          setMediaFiles(prev => prev.filter((_, idx) => idx !== i))
                        }}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ background: 'rgba(0,0,0,0.5)' }}
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                      <div className="absolute inset-x-0 bottom-0 bg-black/55 px-2 py-1 text-[10px] font-medium text-white truncate">
                        {media.file.name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
                </div>
              )}
            </section>

            {/* Mood Display */}
            {selectedMood && (
              <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: '#F5EDE4' }}>
                <span className="text-2xl">{selectedMood}</span>
                <span className="text-sm" style={{ color: '#4A3428' }}>
                  {t('editorFeelToday')} <strong>{moods.find(m => m.emoji === selectedMood)?.label}</strong>
                </span>
              </div>
            )}

            {/* Preview + Seal Buttons */}
            <div ref={sealSectionRef} className="sticky bottom-4 z-30 mfm-surface rounded-2xl p-2 flex gap-2 sm:gap-3">
              <button
                onClick={() => {
                  setError('')
                  if (!content.trim()) {
                    setError(t('editorNeedLetter'))
                    return
                  }
                  if (!deliveryDate) {
                    setError(t('editorNeedDate'))
                    return
                  }
                  const next = !showPreview
                  setShowPreview(next)
                  if (next) {
                    window.setTimeout(() => {
                      document.getElementById('preview-section')?.scrollIntoView({ behavior: 'smooth' })
                    }, 60)
                  }
                }}
                aria-expanded={showPreview}
                data-testid="preview-toggle"
                className="mfm-pressable flex-1 px-4 sm:px-6 py-4 rounded-xl border-2 font-medium transition-all flex items-center justify-center gap-2"
                style={{ 
                  background: '#FFFBF7',
                  borderColor: '#722F37',
                  color: '#722F37'
                }}
              >
                <Eye className="w-5 h-5" />
                {t('editorPreview')}
              </button>
              <Button 
                size="lg" 
                className="flex-1 mfm-pressable" 
                onClick={prepareSealRitual}
                disabled={isSealing}
                loading={isSealing}
              >
                {isSealing ? (
                  t('editorSealing')
                ) : (
                  <>
                    <Lock className="w-5 h-5" />
                    {selectedMood && <span className="ml-2 mr-1">{selectedMood}</span>}
                    {t('editorSeal')}
                  </>
                )}
              </Button>
            </div>

            {/* Preview Section — shown only when the user asks for it */}
            {showPreview && content.trim() && deliveryDate && (
              <div id="preview-section" className="mt-6 p-6 rounded-2xl border-2" style={{ background: '#FFFBF7', borderColor: '#722F37' }}>
                <div className="flex items-center gap-2 mb-4">
                  <Eye className="w-5 h-5" style={{ color: '#722F37' }} />
                  <h3 className="font-semibold" style={{ color: '#722F37' }}>
                    {t('editorPreviewTitle')}
                  </h3>
                </div>
                
                {/* Envelope Design */}
                <div className="rounded-xl overflow-hidden" style={{ background: '#FDF8F3', border: '1px solid #EDE4D8' }}>
                  {/* Envelope Header */}
                  <div className="p-4 text-center border-b" style={{ background: '#722F37' }}>
                    <div className="w-16 h-16 rounded-full mx-auto mb-2 flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.2)' }}>
                      <Feather className="w-8 h-8 text-white" />
                    </div>
                    <p className="text-white text-sm font-medium">{t('editorPreviewLabel')}</p>
                  </div>
                  
                  {/* Letter Content */}
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      {selectedMood && <span className="text-2xl">{selectedMood}</span>}
                      <h4 className="text-lg font-semibold" style={{ color: '#4A3428' }}>
                        {title || t('editorDefaultPreviewTitle')}
                      </h4>
                    </div>
                    <div 
                      className="p-4 rounded-lg whitespace-pre-wrap"
                      style={{ 
                        background: '#F5EDE4',
                        color: '#4A3428',
                        fontFamily: fontStyles.find(f => f.id === fontStyle)?.font,
                        fontSize: '16px',
                        lineHeight: '1.8',
                        maxHeight: '200px',
                        overflow: 'hidden'
                      }}
                    >
                      {content}
                    </div>
                    {voiceMemos.length > 0 && (
                      <div className="mt-4 flex items-center gap-2 p-3 rounded-lg" style={{ background: '#F5EDE4' }}>
                        <Mic className="w-5 h-5" style={{ color: '#722F37' }} />
                        <span className="text-sm" style={{ color: '#4A3428' }}>
                          {t('editorMemoryCount', { count: voiceMemos.length })}
                        </span>
                      </div>
                    )}
                    {mediaFiles.length > 0 && (
                      <div className="mt-4 flex items-center gap-2 p-3 rounded-lg" style={{ background: '#F5EDE4' }}>
                        <ImageIcon className="w-5 h-5" style={{ color: '#722F37' }} />
                        <span className="text-sm" style={{ color: '#4A3428' }}>
                          {t('editorMediaCount', { count: mediaFiles.length })}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Envelope Footer */}
                  <div className="p-4 text-center border-t" style={{ background: '#F5EDE4', borderColor: '#EDE4D8' }}>
                    <p className="text-sm" style={{ color: '#6B5B4F' }}>
                      {t('editorDeliveredOn', { date: safeFormatDeliveryDate(deliveryDate, deliveryTime), time: getSafeDeliveryTime() })}
                    </p>
                    <p className="text-xs mt-1" style={{ color: '#722F37' }}>
                      Message Future Me
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      {/* Voice Memo Recorder */}
      <VoiceMemoRecorder 
        isOpen={showVoiceMemo}
        onClose={() => setShowVoiceMemo(false)}
        onSave={handleVoiceMemoSave}
      />

      <AnimatePresence>
        {showSealingRitual && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0a0806]"
          >
            <TimeKeyRitual
              mode="seal"
              deliveryDate={deliveryDate}
              busy={isSealing}
              onComplete={() => {
                setShowSealingRitual(false)
                sealCapsule()
              }}
              onCancel={() => setShowSealingRitual(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Guest email — the letter's return address, asked at sealing time */}
      <Modal
        open={showGuestEmail}
        onClose={() => { if (!guestSending) setShowGuestEmail(false) }}
        ariaLabel={t('guestSealTitle')}
        panelClassName="w-full max-w-md"
        closeOnBackdrop={!guestSent}
      >
        <div className="w-full rounded-3xl p-8" style={{ background: '#FFFBF7' }}>
          {guestSent ? (
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full" style={{ background: '#D1FAE5' }}>
                <Mail className="h-9 w-9" style={{ color: '#059669' }} />
              </div>
              <h2 className="mb-2 text-2xl font-bold" style={{ color: '#4A3428' }}>{t('guestSealSentTitle')}</h2>
              <p className="text-sm leading-relaxed" style={{ color: '#6B5B4F' }}>
                {t('guestSealSentText', { email: guestEmail.trim() })}
              </p>
            </div>
          ) : (
            <>
              <h2 className="mb-2 text-2xl font-bold" style={{ color: '#4A3428' }}>{t('guestSealTitle')}</h2>
              <p className="mb-6 text-sm leading-relaxed" style={{ color: '#6B5B4F' }}>{t('guestSealText')}</p>
              <form onSubmit={sendGuestLink} className="space-y-4">
                <Input
                  id="guest-email"
                  data-testid="guest-email"
                  type="email"
                  autoComplete="email"
                  label={t('authEmailLabel')}
                  placeholder={t('authEmailPlaceholder')}
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                />
                {guestError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm" style={{ color: '#B91C1C' }}>
                    {guestError}
                  </p>
                )}
                <Button
                  type="submit"
                  data-testid="guest-email-submit"
                  className="mfm-pressable w-full"
                  disabled={guestSending}
                  loading={guestSending}
                >
                  <Mail className="h-5 w-5" />
                  {t('guestSealSend')}
                </Button>
              </form>
            </>
          )}
        </div>
      </Modal>

      {/* Success Modal — dismissing it goes straight to the dashboard */}
      <Modal
        open={showSuccess}
        onClose={() => router.push('/dashboard')}
        ariaLabel={t('editorSuccessTitle')}
        panelClassName="w-full max-w-md"
      >
            <div
              className="w-full rounded-3xl p-8 text-center"
              style={{ background: '#FFFBF7' }}
            >
              <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ background: '#D1FAE5' }}>
                <CheckCircle2 className="w-10 h-10" style={{ color: '#059669' }} />
              </div>
              <h2 className="text-2xl font-bold mb-2" style={{ color: '#4A3428' }}>
                {t('editorSuccessTitle')}
              </h2>
              <p className="mb-6" style={{ color: '#6B5B4F' }}>
                {t('editorSuccessText', { date: deliveryDate ? safeFormatDeliveryDate(deliveryDate, deliveryTime) : '' }).split('\n').map((line, index) => (
                  <span key={line}>
                    {index > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
              <Button onClick={() => router.push('/dashboard')}>
                <Mail className="w-5 h-5" />
                {t('editorOverview')}
              </Button>
            </div>
      </Modal>
    </div>
  )
}

// ─── AI Assistant Button ──────────────────────────────────────────────────

function AIAssistButton({ content, setContent }: { content: string; setContent: (v: string) => void }) {
  const { t, locale } = useI18n()
  const [loading, setLoading] = useState<string | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [resultText, setResultText] = useState('')
  const [errorText, setErrorText] = useState('')

  const actions = [
    { id: 'spellcheck', label: t('aiSpellcheck'), icon: '✓', desc: t('aiSpellcheckDesc') },
    { id: 'polish', label: t('aiPolish'), icon: '✨', desc: t('aiPolishDesc') },
    { id: 'expand', label: t('aiExpand'), icon: '🌱', desc: t('aiExpandDesc') },
    { id: 'continue', label: t('aiContinue'), icon: '✍️', desc: t('aiContinueDesc') },
  ]

  const handleAction = async (action: string) => {
    if (!content.trim()) return
    setLoading(action)
    setErrorText('')
    try {
      const res = await fetch('/api/ai/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: content, action, language: locale }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setErrorText(t('aiTryAgain'))
        return
      }
      if (data.result) {
        setResultText(data.result)
        setShowResult(true)
      }
    } catch {
      setErrorText(t('aiTryAgain'))
    } finally {
      setLoading(null)
    }
  }

  const applyResult = () => {
    setContent(resultText)
    setShowResult(false)
  }

  return (
    <>
      {/* AI Actions — immer sichtbar, ein Klick */}
      <div className="flex flex-wrap gap-1.5">
        {actions.map(a => (
          <button
            key={a.id}
            onClick={() => handleAction(a.id)}
            disabled={loading !== null || !content.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:scale-[1.03] active:scale-[0.97] disabled:opacity-40"
            style={{ background: '#F5EDE4', color: '#4A3428' }}
            title={a.desc}
          >
            <span>{a.icon}</span>
            {loading === a.id ? (
              <span className="w-3 h-3 rounded-full animate-spin" style={{ border: '2px solid #EDE4D8', borderTopColor: '#722F37' }} />
            ) : a.label}
          </button>
        ))}
      </div>
      {errorText && (
        <p className="mt-2 max-w-md rounded-xl border border-primary/10 bg-primary/5 px-3 py-2 text-xs leading-relaxed text-ink-light">
          {errorText}
        </p>
      )}

      {/* Result Modal */}
      <Modal
        open={showResult}
        onClose={() => setShowResult(false)}
        ariaLabel={t('aiSuggestion')}
        panelClassName="w-full max-w-lg"
      >
        <div className="w-full rounded-2xl p-6" style={{ background: '#FFFBF7' }}>
          <p className="text-sm font-semibold text-primary mb-3">{t('aiSuggestion')}</p>
          <div className="p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap" style={{ background: '#F5EDE4', color: '#4A3428', maxHeight: '300px', overflow: 'auto' }}>
            {resultText}
          </div>
          <div className="flex gap-2 mt-4">
            <Button size="sm" onClick={applyResult}>{t('aiApply')}</Button>
            <Button variant="secondary" size="sm" onClick={() => setShowResult(false)}>{t('aiDiscard')}</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
