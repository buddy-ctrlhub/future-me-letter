'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import {
  playLockClickSound,
  triggerHaptic,
} from '@/lib/sounds'

type RitualMode = 'seal' | 'unlock'
type SealPhase = 'insert' | 'close' | 'stamp' | 'breakWax' | 'open' | 'pull' | 'done'

interface TimeKeyRitualProps {
  mode: RitualMode
  onComplete: () => void
  busy?: boolean
  className?: string
  deliveryDate?: string
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value))
}

function formatSealDate(dateValue: string | undefined, locale: string) {
  const date = dateValue ? new Date(`${dateValue}T12:00:00`) : new Date()
  const normalized = Number.isNaN(date.getTime()) ? new Date() : date
  const targetLocale = locale === 'ar' ? 'ar-SA' : locale === 'en' ? 'en-US' : 'de-DE'

  return new Intl.DateTimeFormat(targetLocale, {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  }).format(normalized)
}

export function TimeKeyRitual({
  mode,
  onComplete,
  busy = false,
  className = '',
  deliveryDate,
}: TimeKeyRitualProps) {
  const { locale, t } = useI18n()
  const [phase, setPhase] = useState<SealPhase>(mode === 'seal' ? 'insert' : 'breakWax')
  const [insertProgress, setInsertProgress] = useState(mode === 'seal' ? 0 : 1)
  const [closeProgress, setCloseProgress] = useState(mode === 'seal' ? 0 : 1)
  const [stampProgress, setStampProgress] = useState(mode === 'seal' ? 0 : 1)
  const [pullProgress, setPullProgress] = useState(0)
  const [waxScratchProgress, setWaxScratchProgress] = useState(0)
  const [completed, setCompleted] = useState(false)
  const startYRef = useRef(0)
  const startXRef = useRef(0)
  const lastWaxXRef = useRef(0)
  const lastWaxYRef = useRef(0)
  const movedRef = useRef(0)
  const startInsertRef = useRef(insertProgress)
  const startCloseRef = useRef(closeProgress)
  const startPullRef = useRef(pullProgress)
  const startScratchRef = useRef(waxScratchProgress)
  const activePointerRef = useRef<number | null>(null)
  const closeProgressRef = useRef(closeProgress)
  const insertProgressRef = useRef(insertProgress)
  const pullProgressRef = useRef(pullProgress)
  const waxScratchRef = useRef(waxScratchProgress)
  const phaseRef = useRef(phase)
  // Keep refs in sync
  closeProgressRef.current = closeProgress
  insertProgressRef.current = insertProgress
  pullProgressRef.current = pullProgress
  waxScratchRef.current = waxScratchProgress
  phaseRef.current = phase

  const sealDate = useMemo(() => formatSealDate(deliveryDate, locale), [deliveryDate, locale])
  const flapAngle = -142 + closeProgress * 142
  const sealReady = phase === 'stamp' && stampProgress < 1
  const sealed = stampProgress >= 1
  const dragLayerActive = (mode === 'unlock' && (phase === 'open' || phase === 'pull')) || phase === 'insert' || phase === 'close'
  // Unlock: once the flap opens, a sliver of paper rises into view so the user
  // sees what to pull — but never while the envelope is still sealed.
  const paperTranslate = mode === 'unlock'
    ? 64 - (1 - closeProgress) * 46 - pullProgress * 68
    : -56 + insertProgress * 88
  const paperScale = mode === 'unlock'
    ? 0.95 + pullProgress * 0.05
    : 1 - insertProgress * 0.04
  const topFlapOpen = 1 - closeProgress

  const complete = useCallback(() => {
    if (completed) return
    setCompleted(true)
    setPhase('done')
    triggerHaptic('heavy')
    setTimeout(onComplete, 650)
  }, [completed, onComplete])

  const stampSeal = useCallback(() => {
    if (mode !== 'seal' || phase !== 'stamp' || busy || completed) return

    playLockClickSound()
    triggerHaptic('heavy')
    // Smooth stamp animation: 0 → 1 over 480ms with spring curve
    setStampProgress(1)
    // Delay before completion for full animation sequence
    setTimeout(complete, 1200)
  }, [busy, complete, completed, mode, phase])

  const finishWaxBreak = useCallback(() => {
    if (mode !== 'unlock' || phase !== 'breakWax' || busy || completed) return

    playLockClickSound()
    triggerHaptic('medium')
    setWaxScratchProgress(1)
    setStampProgress(0)
    setTimeout(() => setPhase('open'), 180)
  }, [busy, completed, mode, phase])

  const updateWaxScratch = useCallback((nextProgress: number) => {
    const next = clamp(nextProgress)
    // Sync the ref immediately: pointer events arrive faster than re-renders,
    // and each move accumulates on top of the latest value.
    waxScratchRef.current = next
    setWaxScratchProgress(next)

    // Smooth progression with visual feedback at milestones
    if (next >= 0.95) {
      finishWaxBreak()
    }
  }, [finishWaxBreak])

  const advanceCurrentGesture = useCallback(() => {
    if (busy || completed) return

    if (mode === 'unlock') {
      if (phase === 'open') {
        setCloseProgress(0)
        triggerHaptic('light')
        setPhase('pull')
        return
      }

      if (phase === 'pull') {
        setPullProgress(1)
        playLockClickSound()
        complete()
      }
      return
    }

    if (phase === 'insert') {
      setInsertProgress(1)
      triggerHaptic('light')
      setPhase('close')
      return
    }

    if (phase === 'close') {
      setCloseProgress(1)
      triggerHaptic('medium')
      setPhase('stamp')
      return
    }

    if (phase === 'stamp') {
      stampSeal()
    }
  }, [busy, complete, completed, mode, phase, stampSeal])

  useEffect(() => {
    setPhase(mode === 'seal' ? 'insert' : 'breakWax')
    setInsertProgress(mode === 'seal' ? 0 : 1)
    setCloseProgress(mode === 'seal' ? 0 : 1)
    setStampProgress(mode === 'seal' ? 0 : 1)
    setPullProgress(0)
    setWaxScratchProgress(0)
    setCompleted(false)
  }, [mode])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (busy || completed) return

    activePointerRef.current = event.pointerId
    startYRef.current = event.clientY
    startXRef.current = event.clientX
    movedRef.current = 0
    startInsertRef.current = insertProgress
    startCloseRef.current = closeProgress
    startPullRef.current = pullProgress
    startScratchRef.current = waxScratchProgress
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId || busy || completed) return

    const delta = event.clientY - startYRef.current
    movedRef.current = Math.max(movedRef.current, Math.abs(delta))

    if (mode === 'unlock' && phase === 'open') {
      setCloseProgress(clamp(startCloseRef.current + delta / 130))
      return
    }

    if (mode === 'unlock' && phase === 'pull') {
      setPullProgress(clamp(startPullRef.current - delta / 130))
      return
    }

    if (phase === 'insert') {
      setInsertProgress(clamp(startInsertRef.current + delta / 120))
    }

    if (phase === 'close') {
      setCloseProgress(clamp(startCloseRef.current + delta / 120))
    }
  }

  const onWaxPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (busy || completed || mode !== 'unlock' || phase !== 'breakWax') return

    activePointerRef.current = event.pointerId
    startXRef.current = event.clientX
    startYRef.current = event.clientY
    lastWaxXRef.current = event.clientX
    lastWaxYRef.current = event.clientY
    movedRef.current = 0
    startScratchRef.current = waxScratchProgress
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onWaxPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== event.pointerId || busy || completed || mode !== 'unlock' || phase !== 'breakWax') return

    // Accumulate the actual path length so natural back-and-forth scrubbing
    // makes progress. Measuring from the start point made progress collapse
    // whenever the finger swung back across the seal.
    const dx = event.clientX - lastWaxXRef.current
    const dy = event.clientY - lastWaxYRef.current
    lastWaxXRef.current = event.clientX
    lastWaxYRef.current = event.clientY
    const step = Math.sqrt(dx * dx + dy * dy)
    movedRef.current += step
    updateWaxScratch(waxScratchRef.current + step / 170)
  }

  const onWaxPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== event.pointerId) return

    activePointerRef.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)

    if (busy || completed || mode !== 'unlock' || phase !== 'breakWax') return

    if (movedRef.current < 10) {
      updateWaxScratch(waxScratchRef.current + 0.36)
    }
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return

    activePointerRef.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)

    if (busy || completed) return

    if (movedRef.current < 12) {
      advanceCurrentGesture()
      return
    }

    const currentPhase = phaseRef.current

    if (mode === 'unlock') {
      if (currentPhase === 'open') {
        const next = closeProgressRef.current < 0.74 ? 0 : 1
        setCloseProgress(next)
        if (next === 0) {
          triggerHaptic('light')
          setPhase('pull')
        }
      }

      if (currentPhase === 'pull') {
        const next = pullProgressRef.current > 0.28 ? 1 : 0
        setPullProgress(next)
        if (next === 1) {
          playLockClickSound()
          complete()
        }
      }
      return
    }

    if (currentPhase === 'insert') {
      const next = insertProgressRef.current > 0.35 ? 1 : 0
      setInsertProgress(next)
      if (next === 1) {
        triggerHaptic('light')
        setPhase('close')
      }
      return
    }

    if (currentPhase === 'close') {
      const next = closeProgressRef.current > 0.35 ? 1 : 0
      setCloseProgress(next)
      if (next === 1) {
        triggerHaptic('medium')
        setPhase('stamp')
      }
      return
    }

    if (phase === 'stamp' && movedRef.current < 18) {
      stampSeal()
    }
  }

  const headline = mode === 'unlock'
    ? phase === 'breakWax'
      ? t('ritualBreakWaxHeadline')
      : phase === 'open'
        ? t('ritualUnlockHeadline')
        : phase === 'pull'
          ? t('ritualPullLetterHeadline')
          : t('ritualOpenDoneHeadline')
    : phase === 'insert'
      ? t('ritualInsertHeadline')
      : phase === 'close'
        ? t('ritualCloseHeadline')
        : phase === 'stamp'
          ? t('ritualStampHeadline')
          : t('ritualDoneHeadline')

  const instruction = mode === 'unlock'
    ? phase === 'breakWax'
      ? t('ritualBreakWaxInstruction')
      : phase === 'open'
        ? t('ritualUnlockInstruction')
        : phase === 'pull'
          ? t('ritualPullLetterInstruction')
          : t('ritualOpenDoneInstruction')
    : phase === 'insert'
      ? t('ritualInsertInstruction')
      : phase === 'close'
        ? t('ritualCloseInstruction')
        : phase === 'stamp'
          ? t('ritualStampInstruction')
          : t('ritualDoneInstruction')

  return (
    <section
      data-testid="time-key-ritual"
      className={`relative flex h-full w-full touch-none select-none flex-col items-center justify-center overflow-hidden ${className}`}
      style={{ backgroundColor: 'var(--ritual-bg)', color: 'var(--ritual-text)' }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 38%, rgba(255,255,255,.12), transparent 28%), linear-gradient(145deg, #252017, #12100c 54%, #070605)',
        }}
      />

      <div className="relative z-10 grid h-full w-full max-w-5xl grid-rows-[auto_minmax(0,1fr)_auto] items-center justify-items-center gap-3 px-4 py-5 sm:gap-5 sm:px-5 sm:py-8">
        <header className="relative z-20 flex w-full max-w-3xl items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="mb-1 text-[10px] uppercase tracking-[0.16em] sm:mb-2 sm:text-xs" style={{ color: 'var(--ritual-text-muted)' }}>{t('ritualSealEyebrow')}</p>
            <h2 className="text-2xl font-semibold leading-[1.02] sm:text-5xl">{headline}</h2>
          </div>
          <div className="shrink-0 rounded-full px-3 py-1.5 text-center font-serif text-[11px] font-semibold leading-tight shadow-md sm:px-4 sm:py-2 sm:text-sm" style={{ borderColor: 'rgba(227, 207, 170, 0.25)', backgroundColor: 'rgba(244, 234, 215, 0.08)', color: 'rgba(244, 234, 215, 0.8)' }}>
            {sealDate}
          </div>
        </header>

        <div className="grid h-full w-full min-h-0 place-items-center" style={{ containerType: 'size' }}>
          <div
            data-testid="letter-envelope-ritual"
            className="relative isolate grid aspect-[1.42] w-[min(610px,90vw)] place-items-center sm:aspect-[1.34] sm:w-[min(720px,94vw)]"
            style={{
              width: 'min(610px, 90cqw, 130cqh)',
              ['--insert' as string]: insertProgress,
              ['--close' as string]: closeProgress,
              ['--stamp' as string]: stampProgress,
              ['--flap-angle' as string]: `${flapAngle}deg`,
            }}
          >
            <div className="absolute bottom-[12%] left-[10%] h-[18%] w-[80%] rounded-full bg-black/45 blur-2xl" />

            <div className="relative h-[58%] w-[86%] sm:h-[58%] sm:w-[78%]">
              <div className="absolute inset-0 z-[1] rounded-[6px] shadow-2xl" style={{ background: 'linear-gradient(to bottom right, var(--ritual-envelope-light), var(--ritual-envelope-mid), var(--ritual-envelope-dark))' }} />

              <div className="absolute left-[16%] top-[-22%] z-[4] h-[76%] w-[68%] overflow-hidden rounded-t-[4px]">
                <motion.article
                  className="absolute inset-0 overflow-hidden rounded px-5 py-4 shadow-lg sm:px-7 sm:py-5"
                  animate={{
                    y: `${paperTranslate}%`,
                    scale: paperScale,
                    opacity: mode === 'seal' ? Math.max(0, 1 - insertProgress * 1.15) : Math.min(1, 0.55 + pullProgress * 0.45),
                    rotateZ: mode === 'unlock' && pullProgress > 0 ? pullProgress * 8 : 0,
                  }}
                  transition={{
                    y: { duration: 0.5, ease: [0.34, 1.56, 0.64, 1] },
                    scale: { duration: 0.5 },
                    opacity: { duration: 0.4 },
                    rotateZ: { duration: 0.6 },
                  }}
                  style={{
                    backgroundColor: 'var(--ritual-paper)',
                    backgroundImage: `linear-gradient(90deg, rgba(94,72,43,.08) 1px, transparent 1px), linear-gradient(var(--ritual-paper), var(--ritual-paper-muted))`,
                    backgroundSize: '28px 28px, auto',
                    boxShadow: '0 10px 26px rgba(46,31,17,0.22), inset 0 1px 0 rgba(255,255,255,0.2)',
                  }}
                >
                  <p className="mb-4 truncate font-serif text-lg sm:text-xl" style={{ color: 'var(--ritual-paper)' }}>{t('ritualLetterGreeting')}</p>
                  <div className="mb-3 h-2.5 w-[90%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.2)' }} />
                  <div className="mb-3 h-2.5 w-[76%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.2)' }} />
                  <div className="h-2.5 w-[84%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.2)' }} />
                </motion.article>
              </div>

              <div className="absolute left-[8%] top-[1%] z-[5] h-[22%] w-[84%] bg-gradient-to-b from-[#4e3619]/20 to-transparent blur-sm" />
              <div
                className="absolute left-[10%] top-[18%] z-[5] h-[31%] w-[80%] shadow-inner"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 78% 100%, 22% 100%)',
                  background: 'linear-gradient(180deg, rgba(245,232,204,.96), rgba(218,198,158,.9))',
                }}
              />

              <motion.div
                data-testid="wax-stage"
                className="absolute left-0 top-0 z-[9] h-full w-full origin-top drop-shadow-xl"
                animate={{
                  rotateX: -142 * topFlapOpen,
                  boxShadow: topFlapOpen > 0.5
                    ? '0 8px 16px rgba(0,0,0,0.15)'
                    : '0 20px 40px rgba(0,0,0,0.18)',
                }}
                transition={{
                  rotateX: { duration: 0.65, ease: [0.34, 1.56, 0.64, 1] },
                  boxShadow: { duration: 0.35 },
                }}
                style={{
                  transformOrigin: '50% 0%',
                  transformStyle: 'preserve-3d',
                  pointerEvents: 'none',
                }}
              >
                <div
                  className="absolute inset-0 rounded-t-[6px]"
                  style={{
                    clipPath: 'polygon(0 0, 100% 0, 50% 50%)',
                    background: 'linear-gradient(180deg, rgba(255,255,255,.28), transparent 38%), linear-gradient(145deg, #f2e5d0, #c4ad81)',
                    backfaceVisibility: 'hidden',
                    boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.3)',
                  }}
                />
              </motion.div>

              <div className="absolute inset-0 z-[10] [clip-path:polygon(0_0,50%_50%,0_100%)] bg-gradient-to-r from-[#dfcfad] to-[#c5af83]" />
              <div className="absolute inset-0 z-[10] [clip-path:polygon(100%_0,50%_50%,100%_100%)] bg-gradient-to-l from-[#eadbbd] to-[#c7b185]" />
              <div className="absolute inset-0 z-[11] [clip-path:polygon(0_100%,50%_50%,100%_100%)] bg-gradient-to-b from-[#d8c49d] to-[#bfa473]" />

              {sealReady && (
                <button
                  type="button"
                  data-testid="stamp-target"
                  aria-label={t('ritualStampAria')}
                  className="absolute left-1/2 top-1/2 z-[45] h-[clamp(76px,18vw,118px)] w-[clamp(76px,18vw,118px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#701823]/50 bg-[#781724]/10 shadow-[0_0_0_10px_rgba(112,24,35,.04)] transition-transform active:scale-95"
                  onClick={stampSeal}
                />
              )}

              {mode === 'unlock' && phase === 'breakWax' && (
                <button
                  type="button"
                  data-testid="wax-break-target"
                  aria-label={t('ritualBreakWaxAria')}
                  className="absolute left-1/2 top-1/2 z-[45] h-[clamp(92px,24vw,142px)] w-[clamp(92px,24vw,142px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ffccb8]/20 bg-transparent transition-transform active:scale-95"
                  onPointerDown={onWaxPointerDown}
                  onPointerMove={onWaxPointerMove}
                  onPointerUp={onWaxPointerUp}
                  onPointerCancel={onWaxPointerUp}
                >
                  <span
                    className="absolute left-1/2 top-1/2 h-1.5 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f8eadc]/55 shadow-[0_0_16px_rgba(255,226,215,.38)]"
                    style={{
                      transform: `translate(-50%, -50%) rotate(${-28 + waxScratchProgress * 54}deg) translateX(${waxScratchProgress * 12}px)`,
                      opacity: 0.25 + waxScratchProgress * 0.55,
                    }}
                  />
                </button>
              )}

              <AnimatePresence>
                {sealReady && (
                  <motion.div
                    className="absolute left-1/2 top-[18%] z-[30] h-28 w-20 -translate-x-1/2 pointer-events-none"
                    initial={{ y: -60, opacity: 0, scale: 0.85, rotateZ: -8 }}
                    animate={{ y: [0, 15, 0], opacity: 1, scale: 1, rotateZ: 0 }}
                    exit={{ y: -40, opacity: 0, scale: 0.9, transition: { duration: 0.25, ease: 'easeIn' } }}
                    transition={{
                      default: { duration: 0.6, ease: [0.34, 1.56, 0.64, 1] },
                      y: { duration: 1.2, repeat: Infinity, repeatType: 'mirror', ease: [0.45, 0.05, 0.55, 0.95] },
                      opacity: { duration: 0.5 },
                    }}
                  >
                    {/* Stamp handle - golden wood */}
                    <div className="mx-auto h-16 w-7 rounded-t-full rounded-b-lg bg-gradient-to-b from-[#8b6f47] via-[#c18b45] to-[#6f4722] shadow-lg" style={{
                      boxShadow: 'inset -2px -2px 4px rgba(0,0,0,0.3), 0 4px 8px rgba(0,0,0,0.2)',
                    }} />
                    {/* Stamp face - wax impression */}
                    <div className="grid h-10 w-20 place-items-center rounded-b-2xl rounded-t-lg bg-gradient-to-b from-[#f2cc78] via-[#d4a45f] to-[#9a6426] font-serif text-sm font-bold text-[#462108]/80 shadow-lg" style={{
                      boxShadow: '0 6px 12px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.3)',
                      textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                    }}>
                      {sealDate.slice(0, 5)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div
                data-testid="date-wax-seal"
                className="pointer-events-none absolute left-1/2 top-1/2 z-[30] h-[clamp(66px,16vw,98px)] w-[clamp(66px,16vw,98px)] -translate-x-1/2 -translate-y-1/2"
              >
                <motion.div
                  className="relative grid h-full w-full place-items-center text-center font-serif text-[clamp(11px,2.55vw,16px)] font-bold leading-tight"
                  initial={false}
                  animate={{
                    opacity: mode === 'unlock' && phase === 'breakWax' ? Math.max(0.18, 1 - waxScratchProgress * 0.9) : stampProgress,
                    scale: stampProgress ? [0.15, 1.15, 1.02, 1, 0.98, 1] : 0.72,
                    rotate: mode === 'unlock' ? -waxScratchProgress * 22 : stampProgress ? [0, 2, -2, 1, -0.5, 0] : 0,
                    x: mode === 'unlock' ? waxScratchProgress * 38 : stampProgress ? [0, -3, 3, -1, 0] : 0,
                    y: mode === 'unlock' && phase !== 'breakWax' ? -10 : stampProgress ? [-8, 2, -1, 0] : -waxScratchProgress * 5,
                  }}
                  transition={{
                    duration: stampProgress ? 1.0 : 0.4,
                    ease: stampProgress ? [0.34, 1.56, 0.64, 1] : 'easeOut',
                    opacity: { duration: 0.3 },
                    scale: { duration: stampProgress ? 1.0 : 0.3 },
                    rotate: { duration: stampProgress ? 0.8 : 0.2 },
                    x: { duration: stampProgress ? 0.6 : 0.2 },
                  }}
                  style={{
                    color: 'var(--ritual-paper)',
                    background: 'radial-gradient(circle at 35% 20%, rgba(255,230,220,.5), transparent 12%), radial-gradient(circle at 70% 75%, rgba(20,0,3,.5), transparent 28%), radial-gradient(circle at 50% 50%, #c83642 0%, #a01e2e 35%, #7a1420 65%, #4a0a12 85%, #2a050a 100%)',
                    boxShadow: '0 16px 32px rgba(0,0,0,.42), inset 6px 8px 12px rgba(255,215,200,.25), inset -10px -12px 16px rgba(15,0,2,.6), -8px -3px 0 -6px #8b1a24, 8px 3px 0 -6px #6b101b, 0 -8px 0 -6px #b8273a, 0 8px 0 -6px #5a0d17',
                    borderRadius: '42% 58% 48% 52% / 54% 44% 56% 46%',
                  }}
                >
                  <div className="absolute inset-[8%] rounded-full border-[3px] border-[#ffe0d0]/35 shadow-inner sm:border-4" />
                  <div className="absolute inset-[22%] rounded-full border-2 border-[#ffd9cc]/45 shadow-inner" />
                  <div className="absolute inset-[35%] rounded-full border border-[#ffc9b8]/20" />
                  {mode === 'unlock' && phase === 'breakWax' && (
                    <>
                      <span className="absolute left-[24%] top-[45%] h-1 w-[52%] rounded-full bg-[#ffd6cb]/70" style={{ transform: `rotate(-20deg) scaleX(${waxScratchProgress})`, transformOrigin: 'left center' }} />
                      <span className="absolute left-[34%] top-[31%] h-1 w-[36%] rounded-full bg-[#ffd6cb]/55" style={{ transform: `rotate(38deg) scaleX(${Math.max(0, waxScratchProgress - 0.25) / 0.75})`, transformOrigin: 'left center' }} />
                    </>
                  )}
                  <span className="relative z-[2] grid h-[52%] w-[64%] place-items-center rounded-full border border-[#ffccbe]/25 bg-[#30030a]/20 shadow-inner">
                    {sealDate}
                  </span>
                </motion.div>
              </div>

              <div
                data-testid="key-stage"
                className={`absolute left-0 top-[-44%] z-[40] h-[154%] w-full ${dragLayerActive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
            </div>
          </div>
        </div>

        <footer className="relative z-20 grid w-full max-w-3xl justify-items-center gap-4 text-center">
          <div className="h-1.5 w-[min(520px,88vw)] overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}>
            <div
              className="h-full rounded-full"
              style={{
                backgroundImage: 'linear-gradient(to right, var(--ritual-progress-light), var(--ritual-progress-dark))',
                width: `${mode === 'seal' ? ((insertProgress + closeProgress + stampProgress) / 3) * 100 : ((waxScratchProgress + (1 - closeProgress) + pullProgress) / 3) * 100}%`,
              }}
            />
          </div>
          <p className="min-h-6 px-2 text-sm leading-snug text-[#f2eadb]/90 sm:text-base">{instruction}</p>
          {completed && (
            <motion.div
              className="grid h-20 w-20 place-items-center rounded-full border border-[#d4a574]/40 bg-[#d4a574]/10"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              <Check className="h-9 w-9 text-[#e8bd5a]" />
            </motion.div>
          )}
        </footer>
      </div>
    </section>
  )
}
