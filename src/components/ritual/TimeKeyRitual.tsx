'use client'

/**
 * TimeKeyRitual — the staged letter / envelope / wax-seal experience.
 *
 * Presentation only: every state transition, guard and timing decision
 * lives in useRitualMachine. This component maps pointer gestures onto
 * the machine and renders the envelope from the machine's progress.
 */

import { useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { playLockClickSound, triggerHaptic } from '@/lib/sounds'
import {
  RitualMode,
  RitualPhase,
  SCRATCH_TRAVEL_PX,
  useRitualMachine,
} from './useRitualMachine'

interface TimeKeyRitualProps {
  mode: RitualMode
  onComplete: () => void
  /** Escape key backs out of the ritual (omit to make it uncancelable). */
  onCancel?: () => void
  busy?: boolean
  className?: string
  deliveryDate?: string
}

/** Vertical drag distance (px) that equals full progress for a phase. */
const DRAG_TRAVEL_PX = 120
/** Pointer movement (px) under which a release still counts as a tap. */
const TAP_SLOP_PX = 12

/** Drag direction per phase: +1 = downward drag advances, -1 = upward. */
const DRAG_DIRECTION: Partial<Record<RitualPhase, 1 | -1>> = {
  insert: 1,
  close: 1,
  open: -1,
  pull: -1,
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
  onCancel,
  busy = false,
  className = '',
  deliveryDate,
}: TimeKeyRitualProps) {
  const { locale, t } = useI18n()

  const machine = useRitualMachine({
    mode,
    onComplete,
    busy,
    onPhaseComplete: (phase) => {
      if (phase === 'insert' || phase === 'open') triggerHaptic('light')
      else if (phase === 'close') triggerHaptic('medium')
      else if (phase === 'breakWax') {
        playLockClickSound()
        triggerHaptic('medium')
      } else if (phase === 'stamp' || phase === 'pull') {
        playLockClickSound()
        triggerHaptic('heavy')
      }
    },
  })
  const { phase, progress, completed } = machine

  // ── Gesture controller ─────────────────────────────────────────────────
  const activePointerRef = useRef<number | null>(null)
  const startYRef = useRef(0)
  const movedRef = useRef(0)
  const startProgressRef = useRef(0)
  const lastScratchXRef = useRef(0)
  const lastScratchYRef = useRef(0)

  const dragPhase = DRAG_DIRECTION[phase] ? (phase as 'insert' | 'close' | 'open' | 'pull') : null
  const dragLayerActive = dragPhase !== null && !busy && !completed

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (busy || completed) return

    activePointerRef.current = event.pointerId
    startYRef.current = event.clientY
    movedRef.current = 0
    const current = machine.getPhase()
    startProgressRef.current = current === 'done' ? 1 : machine.getProgress()[current]
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId || busy || completed) return

    const direction = DRAG_DIRECTION[machine.getPhase()]
    if (!direction) return

    const delta = event.clientY - startYRef.current
    movedRef.current = Math.max(movedRef.current, Math.abs(delta))
    const current = machine.getPhase() as 'insert' | 'close' | 'open' | 'pull'
    machine.updateGesture(current, startProgressRef.current + (direction * delta) / DRAG_TRAVEL_PX)
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return

    activePointerRef.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
    if (busy || completed) return

    if (movedRef.current < TAP_SLOP_PX) {
      machine.tapAdvance()
      return
    }

    const current = machine.getPhase()
    if (current !== 'done' && DRAG_DIRECTION[current]) {
      machine.releaseGesture(current as 'insert' | 'close' | 'open' | 'pull')
    }
  }

  // ── Wax-scratch controller (unlock, breakWax phase) ────────────────────
  const onWaxPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (busy || completed || machine.getPhase() !== 'breakWax') return

    activePointerRef.current = event.pointerId
    lastScratchXRef.current = event.clientX
    lastScratchYRef.current = event.clientY
    movedRef.current = 0
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onWaxPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== event.pointerId || busy || completed) return
    if (machine.getPhase() !== 'breakWax') return

    // Accumulate real path length so natural back-and-forth scrubbing keeps
    // making progress instead of collapsing when the finger swings back.
    const dx = event.clientX - lastScratchXRef.current
    const dy = event.clientY - lastScratchYRef.current
    lastScratchXRef.current = event.clientX
    lastScratchYRef.current = event.clientY
    const step = Math.hypot(dx, dy)
    movedRef.current += step
    machine.updateGesture('breakWax', machine.getProgress().breakWax + step / SCRATCH_TRAVEL_PX)
  }

  const onWaxPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== event.pointerId) return

    activePointerRef.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
    if (busy || completed || machine.getPhase() !== 'breakWax') return

    if (movedRef.current < TAP_SLOP_PX) {
      machine.tapAdvance()
    }
  }

  // ── Escape backs out (only while nothing is committed yet) ─────────────
  useEffect(() => {
    if (!onCancel) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy && !completed) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel, busy, completed])

  // ── Derived visual values (view = pure function of machine progress) ───
  const sealDate = useMemo(() => formatSealDate(deliveryDate, locale), [deliveryDate, locale])

  const insertProgress = mode === 'seal' ? progress.insert : 1
  const closeProgress = mode === 'seal' ? progress.close : 1 - progress.open
  const stampProgress = mode === 'seal' ? progress.stamp : 1
  const pullProgress = progress.pull
  const waxScratchProgress = progress.breakWax

  const topFlapOpen = 1 - closeProgress
  const sealReady = phase === 'stamp' && stampProgress < 1
  const paperTranslate = mode === 'unlock'
    ? 64 - (1 - closeProgress) * 46 - pullProgress * 68
    : -56 + insertProgress * 88
  const paperScale = mode === 'unlock'
    ? 0.95 + pullProgress * 0.05
    : 1 - insertProgress * 0.04
  // Unlock: the seal fades and slides aside as it is scratched loose.
  const sealOpacity = mode === 'unlock'
    ? phase === 'breakWax'
      ? Math.max(0.18, 1 - waxScratchProgress * 0.9)
      : 0
    : stampProgress

  const phaseText = (map: Partial<Record<RitualPhase, string>>) => map[phase] ?? ''

  const headline = mode === 'unlock'
    ? phaseText({
        breakWax: t('ritualBreakWaxHeadline'),
        open: t('ritualUnlockHeadline'),
        pull: t('ritualPullLetterHeadline'),
        done: t('ritualOpenDoneHeadline'),
      })
    : phaseText({
        insert: t('ritualInsertHeadline'),
        close: t('ritualCloseHeadline'),
        stamp: t('ritualStampHeadline'),
        done: t('ritualDoneHeadline'),
      })

  const instruction = mode === 'unlock'
    ? phaseText({
        breakWax: t('ritualBreakWaxInstruction'),
        open: t('ritualUnlockInstruction'),
        pull: t('ritualPullLetterInstruction'),
        done: t('ritualOpenDoneInstruction'),
      })
    : phaseText({
        insert: t('ritualInsertInstruction'),
        close: t('ritualCloseInstruction'),
        stamp: t('ritualStampInstruction'),
        done: t('ritualDoneInstruction'),
      })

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
            // Cap the envelope by the available cell height (container query units)
            // so it never spills over the headline or the instruction footer.
            // Browsers without cq units ignore this and keep the class width.
            width: 'min(610px, 90cqw, 130cqh)',
          }}
        >
          <div className="absolute bottom-[12%] left-[10%] h-[18%] w-[80%] rounded-full bg-black/45 blur-2xl" />

          <div className="relative h-[58%] w-[86%] sm:h-[58%] sm:w-[78%]">
            <div className="absolute inset-0 z-[1] rounded-[6px] shadow-2xl" style={{ background: 'linear-gradient(to bottom right, var(--ritual-envelope-light), var(--ritual-envelope-mid), var(--ritual-envelope-dark))' }} />

            <div className="absolute left-[16%] top-[-22%] z-[4] h-[76%] w-[68%] overflow-hidden rounded-t-[4px]">
              <article
                className="absolute inset-0 overflow-hidden rounded px-5 py-4 shadow-[0_10px_26px_rgba(46,31,17,.22)] sm:px-7 sm:py-5"
                style={{
                  transform: `translateY(${paperTranslate}%) scale(${paperScale})`,
                  backgroundImage: 'linear-gradient(90deg, rgba(94,72,43,.08) 1px, transparent 1px), linear-gradient(var(--ritual-paper), var(--ritual-paper-muted))',
                  backgroundSize: '28px 28px, auto',
                  opacity: mode === 'seal' ? Math.max(0, 1 - insertProgress * 1.2) : Math.min(1, 0.5 + pullProgress * 0.5),
                }}
              >
                <p className="mb-4 truncate font-serif text-lg sm:text-xl" style={{ color: 'rgba(74, 52, 40, 0.85)' }}>{t('ritualLetterGreeting')}</p>
                <div className="mb-3 h-2.5 w-[90%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.2)' }} />
                <div className="mb-3 h-2.5 w-[76%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.2)' }} />
                <div className="h-2.5 w-[84%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.2)' }} />
              </article>
            </div>

            <div className="absolute left-[8%] top-[1%] z-[5] h-[22%] w-[84%] bg-gradient-to-b from-[#4e3619]/20 to-transparent blur-sm" />
            <div
              className="absolute left-[10%] top-[18%] z-[5] h-[31%] w-[80%] shadow-inner"
              style={{
                clipPath: 'polygon(0 0, 100% 0, 78% 100%, 22% 100%)',
                background: 'linear-gradient(180deg, rgba(245,232,204,.96), rgba(218,198,158,.9))',
              }}
            />

            {/* Crease shadow — deepens as the flap folds down, vanishes when open */}
            <div
              className="pointer-events-none absolute left-0 top-0 z-[8] h-[8%] w-full"
              style={{
                background: 'linear-gradient(180deg, rgba(58,40,18,.35), transparent)',
                opacity: closeProgress,
              }}
            />

            <div
              data-testid="wax-stage"
              className="absolute left-0 top-0 z-[9] h-full w-full origin-top drop-shadow-2xl"
              style={{
                transform: `perspective(900px) rotateX(${-142 * topFlapOpen}deg)`,
                transformOrigin: '50% 0%',
                transformStyle: 'preserve-3d',
                pointerEvents: 'none',
              }}
            >
              {/* Outer face of the flap */}
              <div
                className="absolute inset-0 rounded-t-[6px]"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 50%)',
                  background: 'linear-gradient(180deg, rgba(255,255,255,.24), transparent 42%), linear-gradient(145deg, #f0e2c7, #bca174)',
                  backfaceVisibility: 'hidden',
                }}
              />
              {/* Inner face — visible while the flap stands open. Without it the
                  flap simply vanished mid-rotation (backface-hidden, no back). */}
              <div
                className="absolute inset-0 rounded-t-[6px]"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 50%)',
                  background: 'linear-gradient(200deg, #e2cfa9, #b39a6c 70%)',
                  boxShadow: 'inset 0 -6px 14px rgba(74,52,40,.25)',
                  transform: 'rotateX(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              />
            </div>

            <div className="absolute inset-0 z-[10] [clip-path:polygon(0_0,50%_50%,0_100%)] bg-gradient-to-r from-[#dfcfad] to-[#c5af83]" />
            <div className="absolute inset-0 z-[10] [clip-path:polygon(100%_0,50%_50%,100%_100%)] bg-gradient-to-l from-[#eadbbd] to-[#c7b185]" />
            <div className="absolute inset-0 z-[11] [clip-path:polygon(0_100%,50%_50%,100%_100%)] bg-gradient-to-b from-[#d8c49d] to-[#bfa473]" />

            {sealReady && (
              <button
                type="button"
                data-testid="stamp-target"
                aria-label={t('ritualStampAria')}
                className="absolute left-1/2 top-1/2 z-[45] h-[clamp(76px,18vw,118px)] w-[clamp(76px,18vw,118px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#701823]/50 bg-[#781724]/10 shadow-[0_0_0_10px_rgba(112,24,35,.04)] transition-transform active:scale-95"
                onClick={() => machine.tapAdvance()}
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
                  initial={{ y: -32, opacity: 0, scale: 0.96 }}
                  animate={{ y: [0, 10, 0], opacity: 1, scale: 1 }}
                  exit={{ y: -34, opacity: 0, transition: { duration: 0.3, ease: 'easeOut' } }}
                  transition={{
                    // Repeat only the hover bob — an unbounded repeat on the shared
                    // transition keeps the exit animation alive forever, so the stamp
                    // tool never unmounts after sealing.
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

            <div
              data-testid="date-wax-seal"
              className="pointer-events-none absolute left-1/2 top-1/2 z-[30] h-[clamp(66px,16vw,98px)] w-[clamp(66px,16vw,98px)] -translate-x-1/2 -translate-y-1/2"
            >
              <motion.div
                className="relative grid h-full w-full place-items-center text-center font-serif text-[clamp(11px,2.55vw,16px)] font-bold leading-tight"
                initial={false}
                animate={{
                  opacity: sealOpacity,
                  // The stamp "thud" keyframes belong to seal mode only; in unlock
                  // the seal sits at rest so scratch updates never restart them.
                  scale: mode === 'seal' ? (stampProgress >= 1 ? [0.2, 1.13, 0.95, 1] : 0.72) : 1,
                  rotate: mode === 'unlock' ? -waxScratchProgress * 18 : 0,
                  x: mode === 'unlock' ? waxScratchProgress * 34 : 0,
                  y: mode === 'unlock' && phase !== 'breakWax' ? -10 : -waxScratchProgress * 4,
                }}
                transition={{ duration: 0.62, ease: 'easeOut' }}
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
              className="h-full rounded-full transition-[width] duration-150 ease-out"
              style={{
                backgroundImage: 'linear-gradient(to right, var(--ritual-progress-light), var(--ritual-progress-dark))',
                width: `${machine.overallProgress * 100}%`,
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
