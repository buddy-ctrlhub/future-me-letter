'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import {
  playLockClickSound,
  triggerHaptic,
} from '@/lib/sounds'
import { PremiumWaxSeal } from './PremiumWaxSeal'
import { PremiumEnvelope } from './PremiumEnvelope'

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
            <div className="relative h-[58%] w-[86%] sm:h-[58%] sm:w-[78%]">
              {/* Premium Envelope Component */}
              <PremiumEnvelope
                insertProgress={insertProgress}
                closeProgress={closeProgress}
                flapAngle={flapAngle}
                topFlapOpen={topFlapOpen}
              />

              {/* Stamp target button */}
              {sealReady && (
                <button
                  type="button"
                  data-testid="stamp-target"
                  aria-label={t('ritualStampAria')}
                  className="absolute left-1/2 top-1/2 z-[45] h-[clamp(76px,18vw,118px)] w-[clamp(76px,18vw,118px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#701823]/50 bg-[#781724]/10 shadow-[0_0_0_10px_rgba(112,24,35,.04)] transition-transform active:scale-95"
                  onClick={stampSeal}
                />
              )}

              {/* Wax break target button */}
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

              {/* Stamp tool animation */}
              <AnimatePresence>
                {sealReady && (
                  <motion.div
                    className="absolute left-1/2 top-[18%] z-[30] h-28 w-20 -translate-x-1/2 pointer-events-none"
                    initial={{ y: -32, opacity: 0, scale: 0.96 }}
                    animate={{ y: [0, 10, 0], opacity: 1, scale: 1 }}
                    exit={{ y: -34, opacity: 0, transition: { duration: 0.3, ease: 'easeOut' } }}
                    transition={{
                      y: { duration: 0.9, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
                      opacity: { duration: 0.4 },
                      scale: { duration: 0.4 },
                    }}
                  >
                    <div className="mx-auto h-16 w-7 rounded-t-full rounded-b-lg bg-gradient-to-r from-[#6f4722] via-[#c18b45] to-[#5b3718] shadow-inner" />
                    <div className="grid h-10 w-20 place-items-center rounded-b-2xl rounded-t-lg bg-gradient-to-br from-[#f2cc78] to-[#9a6426] font-serif text-sm font-bold text-[#462108]/80 shadow-xl">
                      {sealDate.slice(0, 5)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Premium Wax Seal Component */}
              <PremiumWaxSeal
                stampProgress={stampProgress}
                waxScratchProgress={waxScratchProgress}
                mode={mode}
                phase={phase}
                date={sealDate}
              />

              {/* Drag layer for gesture control */}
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
