/* Dflr | Message Future Me | 2026. */
/* Akt II: Das Wiedersehen — Der Moment der Wahrheit. */

'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Capsule } from '@/lib/types'
import { Button } from '@/components/ui/Button'
import { formatDate, getCountdownText } from '@/lib/utils'
import { ArrowLeft, Calendar, Eye, Send, Lock, KeyRound, Shield, RefreshCw } from 'lucide-react'
import { TimeKeyRitual } from '@/components/ritual/TimeKeyRitual'
import { DustParticles } from '@/components/DustParticles'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useHybridParallax } from '@/lib/parallax'
import { createDemoCapsules, isDevPreviewMode } from '@/lib/dev-mode'

import { useI18n } from '@/lib/i18n'

// Media lives in the private capsule-media bucket as an object path
// (<uid>/<capsuleId>/file). Sign it on read; older letters may still store
// a full public URL, which is used as-is.
function useMediaUrl(value: string) {
  const [url, setUrl] = useState(value.startsWith('http') ? value : '')
  const supabase = createClient()

  useEffect(() => {
    if (value.startsWith('http')) {
      setUrl(value)
      return
    }
    let active = true
    // 1h is enough for one visit; every page load signs again.
    supabase.storage
      .from('capsule-media')
      .createSignedUrl(value, 60 * 60)
      .then((result: { data?: { signedUrl?: string } | null }) => {
        const signedUrl = result?.data?.signedUrl
        if (active && signedUrl) setUrl(signedUrl)
      })
    return () => {
      active = false
    }
  }, [supabase, value])

  return url
}

function LetterImage({ value, alt }: { value: string; alt: string }) {
  const src = useMediaUrl(value)
  if (!src) return null
  return (
    <img
      src={src}
      alt={alt}
      className="rounded-xl w-full h-48 object-cover"
      style={{ border: '1px solid rgba(28, 25, 23, 0.1)' }}
    />
  )
}

function LetterAudio({ value }: { value: string }) {
  const src = useMediaUrl(value)
  if (!src) return null
  return (
    <audio controls className="w-full" style={{ accentColor: '#5A1E24' }}>
      <source src={src} type="audio/webm" />
    </audio>
  )
}

export default function CapsuleViewPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t, dir, locale } = useI18n()
  const reducedMotion = useReducedMotion() ?? false
  const isPrintMode = searchParams.get('print') === '1'
  const [capsule, setCapsule] = useState<Capsule | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorKind, setErrorKind] = useState<'' | 'missing' | 'network'>('')
  const [retry, setRetry] = useState(0)
  const [isSealBreaking, setIsSealBreaking] = useState(false)
  const [isContentVisible, setIsContentVisible] = useState(false)
  const [showDust, setShowDust] = useState(false)
  // An opened letter stays opened for this visit; the ritual is replayable.
  const [openedBefore, setOpenedBefore] = useState(false)
  const [ritualRun, setRitualRun] = useState(0)
  const revealTimerRef = useRef<number | null>(null)

  const id = params.id as string
  const openedKey = `mfm-opened:${id}`
  const supabase = createClient()

  // Parallax ref for the paper — dezent (±5px), kein Lesen behindern
  const paperRef = useHybridParallax({ sensitivity: 0.02, maxOffset: 5, smoothing: 0.04 })

  useEffect(() => {
    let active = true
    const fetchCapsule = async () => {
      setLoading(true)
      try {
        // Dev preview (?test=1): demo capsules keep the ritual reachable for
        // local browser verification without a session. Disabled in production.
        if (isDevPreviewMode()) {
          const demo = createDemoCapsules(locale).find((item) => item.id === id)
          if (demo) {
            if (!active) return
            setCapsule(demo)
            setErrorKind('')
            return
          }
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (!active) return

        if (!user) {
          router.push('/auth')
          return
        }

        const { data, error: fetchError } = await supabase
          .from('capsules')
          .select('*')
          .eq('id', id)
          .eq('user_id', user.id)
          .single()

        if (!active) return
        if (fetchError) {
          // PGRST116 = no row: the letter is missing. Everything else is a
          // real failure (network, auth, server) and must say so.
          setErrorKind(fetchError.code === 'PGRST116' ? 'missing' : 'network')
          return
        }

        setCapsule(data)
        setErrorKind('')
        if (isPrintMode) {
          setIsSealBreaking(true)
          setIsContentVisible(true)
        }
      } catch (err) {
        console.error('Error:', err)
        if (active) setErrorKind('network')
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchCapsule()
    return () => {
      active = false
    }
  }, [id, locale, supabase, router, searchParams, t, isPrintMode, retry])

  useEffect(() => {
    if (isPrintMode && isContentVisible) {
      const timer = window.setTimeout(() => window.print(), 400)
      return () => window.clearTimeout(timer)
    }
  }, [isPrintMode, isContentVisible])

  // Revisits skip the ritual: the letter was already opened in this session.
  useEffect(() => {
    let opened = false
    try {
      opened = window.sessionStorage.getItem(openedKey) === '1'
    } catch {
      // Private mode without storage: replay the ritual, nothing breaks.
    }
    setOpenedBefore(opened)
    if (opened) {
      setIsSealBreaking(true)
      setIsContentVisible(true)
    }
  }, [openedKey])

  // The reveal delay must not outlive the page.
  useEffect(() => () => {
    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current)
  }, [])

  useEffect(() => {
    if (isContentVisible && !isPrintMode) paperRef.current?.focus({ preventScroll: true })
  }, [isContentVisible, isPrintMode, paperRef])

  const handleSealBreak = useCallback(() => {
    // Stille nach dem Bruch — der Moment der Wahrheit.
    setShowDust(true)
    setIsSealBreaking(true)
    // The letter is open from now on: the "already opened / replay" line
    // must be there immediately, not only after a reload.
    setOpenedBefore(true)
    try {
      window.sessionStorage.setItem(openedKey, '1')
    } catch {
      // No storage, no memory of the open — only affects this nicety.
    }

    // Letter appears with a soft fade-in; short enough that it is readable
    // about 1.2s after the last gesture.
    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current)
    revealTimerRef.current = window.setTimeout(
      () => setIsContentVisible(true),
      reducedMotion ? 150 : 350,
    )
  }, [openedKey, reducedMotion])

  const replayRitual = useCallback(() => {
    try {
      window.sessionStorage.removeItem(openedKey)
    } catch {
      // Nothing stored, nothing to clear.
    }
    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current)
    setOpenedBefore(false)
    setIsSealBreaking(false)
    setIsContentVisible(false)
    setShowDust(false)
    setRitualRun((run) => run + 1)
  }, [openedKey])

  // Capsule is readable if: status is 'sent'/'delivered' OR delivery date has passed
  const isReady = capsule?.status === 'sent' || capsule?.status === 'delivered' ||
    (capsule ? new Date() >= new Date(capsule.delivery_date) : false)

  // Capsule is fully locked only if: scheduled AND delivery date not yet passed
  const isFullyLocked = Boolean(capsule) &&
    capsule!.status === 'scheduled' &&
    new Date() < new Date(capsule!.delivery_date) &&
    new Date() < new Date(capsule!.lock_preview_at)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FDF8F3' }}>
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 border-4 rounded-full animate-spin"
            style={{ borderColor: '#F5EDE4', borderTopColor: '#722F37' }}
          />
          <p style={{ color: '#6B5B4F', fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
            {t('openLoading')}
          </p>
        </div>
      </div>
    )
  }

  if (errorKind || !capsule) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FDF8F3' }}>
        <div className="text-center px-6">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ background: '#FEF2F2' }}
          >
            <Lock className="w-8 h-8" style={{ color: '#DC2626' }} />
          </div>
          <h1 className="text-2xl font-bold mb-6" style={{ color: '#4A3428', fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
            {errorKind === 'network' ? t('openNetworkError') : t('openMissing')}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {errorKind === 'network' && (
              <Button onClick={() => setRetry((count) => count + 1)}>{t('openRetry')}</Button>
            )}
            <Link href='/dashboard'>
              <Button variant="secondary">{t('openBack')}</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Reduced motion: every reveal is the same short fade, no stagger.
  const reveal = (delay: number, duration: number) =>
    reducedMotion ? { duration: 0.15 } : { delay, duration }

  return (
    <div className="min-h-screen relative overflow-hidden mfm-page">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-56 w-[44rem] rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-16 right-8 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />
      </div>
      {/* Dust Particles Layer */}
      <div className="fixed inset-0 pointer-events-none z-40">
        <DustParticles trigger={showDust} count={45} duration={3500} />
      </div>

      {/* Header */}
      <header
        className="sticky top-0 z-50 border-b backdrop-blur-md"
        style={{ background: 'rgba(255, 251, 247, 0.9)', borderColor: '#EDE4D8' }}
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 px-6 py-4">
          <Link
            href='/dashboard'
            className="inline-flex items-center gap-2 transition-opacity hover:opacity-70"
            style={{ color: '#6B5B4F' }}
          >
            <ArrowLeft className={`w-5 h-5 ${dir === 'rtl' ? 'rtl-flip' : ''}`} />
            <span className="text-sm font-medium">{t('openBack')}</span>
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="relative z-10 max-w-3xl mx-auto px-6 py-12">

        {/* LOCKED STATE — Noch nicht verfügbar */}
        {isFullyLocked ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mfm-neon-shell rounded-[28px] p-8"
          >
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8"
              style={{ background: 'rgba(114, 47, 55, 0.1)' }}
            >
              <Lock className="w-12 h-12" style={{ color: '#722F37' }} />
            </div>

            <h1 className="text-3xl font-bold mb-4" style={{ color: '#4A3428', fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
              {t('openLockedTitle')}
            </h1>

            <p className="text-lg mb-8" style={{ color: '#6B5B4F' }}>
              {t('openLockedText', { date: formatDate(capsule.delivery_date, locale) })}
            </p>
            <div className="mfm-keyline mb-6" />

            <div
              className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl border"
              style={{ background: '#FFFBF7', borderColor: '#EDE4D8' }}
            >
              <Calendar className="w-6 h-6" style={{ color: '#722F37' }} />
              <span className="text-lg font-medium" style={{ color: '#4A3428' }}>
                {getCountdownText(capsule.delivery_date, locale)}
              </span>
            </div>
          </motion.div>
        ) : isReady ? (
          <>
            {/* Meta Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 text-center mfm-neon-shell rounded-[24px] p-5"
            >
              <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-primary/5 px-2.5 py-0.5 text-[11px] font-medium text-primary/80">
                  <KeyRound className="w-3 h-3" />
                  {t('openKey')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/10 px-2.5 py-0.5 text-[11px] font-medium text-ink/80">
                  <Calendar className="w-3 h-3" />
                  {t('openArrivalDay')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700/90">
                  <Shield className="w-3 h-3" />
                  {t('openSealed')}
                </span>
              </div>
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium mb-3"
                style={{
                  background: capsule.status === 'sent' || capsule.status === 'delivered'
                    ? '#D1FAE5'
                    : '#F5EDE4',
                  color: capsule.status === 'sent' || capsule.status === 'delivered'
                    ? '#059669'
                    : '#6B5B4F'
                }}
              >
                {capsule.status === 'sent' || capsule.status === 'delivered' ? (
                  <>
                    <Send className="w-4 h-4" />
                    {t('openArrived')}
                  </>
                ) : (
                  <>
                    <Calendar className="w-4 h-4" />
                    {getCountdownText(capsule.delivery_date, locale)}
                  </>
                )}
              </div>

              <p className="text-sm" style={{ color: '#8B7355' }}>
                {new Date(capsule.delivery_date) <= new Date(capsule.created_at)
                  ? t('openMetaArrived', { date: formatDate(capsule.delivery_date, locale) })
                  : t('openMeta', { created: formatDate(capsule.created_at, locale), delivery: formatDate(capsule.delivery_date, locale) })}
              </p>
            </motion.div>

            {/* === AKT II: DAS WIEDERSEHEN === */}

            {/* Revisit: the letter was already opened in this session, so the
                ritual is offered again instead of forced again. */}
            {openedBefore && isContentVisible && (
              <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
                <span
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#EDE4D8] bg-[#FFFBF7] px-4 py-1.5 text-xs font-semibold"
                  style={{ color: '#6B5B4F' }}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {t('openAlreadyOpened')}
                </span>
                <button
                  type="button"
                  onClick={replayRitual}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#722F37]/25 bg-[#FFFBF7] px-4 py-2 text-xs font-semibold text-[#722F37] transition-transform duration-150 active:scale-[0.97] [@media(hover:hover)]:hover:bg-[#722F37]/5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('openReplayRitual')}
                </button>
              </div>
            )}

            {/* Phase 2: Der Brief entfaltet sich */}
            <AnimatePresence>
              {isContentVisible && (
                <motion.div
                  ref={paperRef as any}
                  tabIndex={-1}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reducedMotion
                    ? { duration: 0.15 }
                    : {
                        duration: 0.5,
                        ease: [0.25, 0.46, 0.45, 0.94]
                      }}
                  className="relative mfm-print-letter-content outline-none"
                >
                  {/* Shadow */}
                  <div
                    className="absolute inset-0 rounded-2xl transform translate-y-2 translate-x-1"
                    style={{
                      background: 'rgba(139, 115, 85, 0.15)',
                      filter: 'blur(20px)',
                    }}
                  />

                  {/* Content Paper — Antique Bone */}
                  <div
                    className="relative rounded-2xl p-8 md:p-12 border border-[#e5d7c3]"
                    style={{
                      background: '#F9F3E6', // Antique Bone
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                    }}
                  >
                    {/* Title */}
                    {capsule.title && (
                      <motion.h1
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={reveal(0.1, 0.4)}
                        className="text-2xl md:text-3xl font-bold mb-8"
                        style={{ color: '#1C1917', fontFamily: "'Cormorant Garamond', Georgia, serif", overflowWrap: 'anywhere' }}
                      >
                        {capsule.title}
                      </motion.h1>
                    )}

                    {/* Content */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={reveal(0.2, 0.5)}
                      className="mfm-print-letter-content whitespace-pre-wrap text-lg leading-8"
                      style={{ color: '#1C1917', fontFamily: "'Courier Prime', 'Courier New', monospace", overflowWrap: 'anywhere' }}
                    >
                      {capsule.content}
                    </motion.div>

                    {/* Images */}
                    {capsule.images && (() => {
                      try {
                        const images = JSON.parse(capsule.images)
                        return images.length > 0 ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={reveal(0.35, 0.5)}
                            className="mt-8 grid grid-cols-2 md:grid-cols-3 gap-4"
                          >
                            {images.map((url: string, i: number) => (
                              <LetterImage key={i} value={url} alt={t('openImageAlt', { index: i + 1 })} />
                            ))}
                          </motion.div>
                        ) : null
                      } catch {
                        return null
                      }
                    })()}

                    {/* Audio */}
                    {capsule.audio_urls && (() => {
                      try {
                        const audioUrls = JSON.parse(capsule.audio_urls)
                        return audioUrls.length > 0 ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={reveal(0.45, 0.5)}
                            className="mt-8 space-y-4"
                          >
                            <h3 className="text-lg font-semibold" style={{ color: '#1C1917', fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
                              {t('openVoice')}
                            </h3>
                            {audioUrls.map((url: string, i: number) => (
                              <LetterAudio key={i} value={url} />
                            ))}
                          </motion.div>
                        ) : null
                      } catch {
                        return null
                      }
                    })()}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer Quote — Stille, bedeutungsvolle Stille */}
            <AnimatePresence>
              {isContentVisible && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={reveal(0.6, 0.8)}
                  className="text-center mt-16"
                >
                  <p
                    className="text-sm italic"
                    style={{
                      color: '#6B5B4F',
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      letterSpacing: '0.5px'
                    }}
                  >
                    {t('openQuote')}
                  </p>
                  <p
                    className="text-xs mt-4"
                    style={{ color: '#8B7355' }}
                  >
                    Dflr · Message Future Me
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        ) : (
          // Preview state: drafts, the 24h preview window (lock_preview_at)
          // and print mode must never render an empty screen.
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mfm-neon-shell rounded-[28px] p-8"
          >
            <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <Eye className="w-3.5 h-3.5" />
                {t('openPreviewTitle')}
              </span>
            </div>
            {capsule.title && (
              <h1
                className="mb-5 text-2xl font-bold md:text-3xl"
                style={{ color: '#4A3428', fontFamily: "'Cormorant Garamond', Georgia, serif", overflowWrap: 'anywhere' }}
              >
                {capsule.title}
              </h1>
            )}
            <div
              className="mfm-print-letter-content whitespace-pre-wrap rounded-xl border border-[#EDE4D8] bg-[#FFFBF7] p-5 text-lg leading-8"
              style={{ color: '#1C1917', fontFamily: "'Courier Prime', 'Courier New', monospace", overflowWrap: 'anywhere' }}
            >
              {capsule.content}
            </div>
            <p className="mt-6 text-center text-sm" style={{ color: '#8B7355' }}>
              {t('openPreviewText', { date: formatDate(capsule.delivery_date, locale) })}
            </p>
            <div className="mt-6 text-center">
              <Link href="/dashboard">
                <Button variant="secondary">{t('openBack')}</Button>
              </Link>
            </div>
          </motion.div>
        )}
      </main>

      {/* Opening Ritual as the last layer of the page: outside main's stacking
          context, so the sticky header never paints above it. */}
      <AnimatePresence>
        {isReady && !isSealBreaking && !isPrintMode && (
          <motion.div
            key="ritual-container"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.15 : undefined }}
            className="fixed inset-0 z-50 bg-[#0a0806]"
          >
            <TimeKeyRitual
              key={ritualRun}
              mode="unlock"
              skippable
              deliveryDate={capsule.delivery_date}
              onComplete={handleSealBreak}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
