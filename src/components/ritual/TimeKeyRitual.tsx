'use client'

/**
 * TimeKeyRitual — the staged letter / envelope / wax-seal experience.
 *
 * Visual model (one physically coherent scene):
 * - The envelope is layered like a real one: back panel → interior slot →
 *   the letter paper → front pocket → flap → wax seal. The paper slides
 *   INTO the pocket, never behind translucent layers.
 * - The flap travels a full arc (−178° open → 0° closed) around its top
 *   edge. While open it stands folded back BEHIND the paper; passing the
 *   edge-on point it switches stacking order and folds down OVER the
 *   pocket. The switch happens while the flap is invisible (edge-on),
 *   so it never pops.
 * - Sealing: a brass stamp hovers over the flap tip, descends on press,
 *   and the wax blooms beneath it. Unlocking: cracks grow across the wax
 *   while scratching; at the break the seal splits in two and falls away.
 *
 * All state transitions, guards and timing live in useRitualMachine;
 * this component maps pointer gestures onto the machine and renders the
 * scene as a pure function of its progress.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import {
  playCrackSound,
  playPaperReleaseSound,
  playRustleSound,
  playWaxPressSound,
  triggerHaptic,
} from '@/lib/sounds'
import {
  RitualMode,
  RitualPhase,
  SCRATCH_TRAVEL_PX,
  useRitualMachine,
} from './useRitualMachine'

interface TimeKeyRitualProps {
  mode: RitualMode
  onComplete: () => void
  busy?: boolean
  className?: string
  deliveryDate?: string
  /** Offer the leave path (skip button + Escape). The caller decides what
   * leaving means; the ritual itself never blocks the user. */
  skippable?: boolean
}

/** Vertical drag distance (px) that equals full progress for a phase. */
const DRAG_TRAVEL_PX = 130
/** Pointer movement (px) under which a release still counts as a tap. */
const TAP_SLOP_PX = 12
/** Reduced motion: no arcs, no springs, no loops — only this short fade. */
const REDUCED_DURATION = 0.15

/** Drag direction per phase: +1 = downward drag advances, -1 = upward. */
const DRAG_DIRECTION: Partial<Record<RitualPhase, 1 | -1>> = {
  insert: 1,
  close: 1,
  open: -1,
  pull: -1,
}

const spring = { type: 'spring' as const, stiffness: 320, damping: 32 }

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

function releaseCapture(element: Element, pointerId: number) {
  // Pointer capture is dropped automatically on pointercancel; releasing
  // twice throws, so only release what we still hold.
  if (element.hasPointerCapture?.(pointerId)) element.releasePointerCapture(pointerId)
}

export function TimeKeyRitual({
  mode,
  onComplete,
  busy = false,
  className = '',
  deliveryDate,
  skippable = false,
}: TimeKeyRitualProps) {
  const { locale, t, dir } = useI18n()
  const isRtl = dir === 'rtl'
  const reducedMotion = useReducedMotion() ?? false
  const settle = reducedMotion ? { duration: REDUCED_DURATION, ease: 'easeOut' as const } : spring

  const machine = useRitualMachine({
    mode,
    onComplete,
    busy,
    onPhaseComplete: (phase) => {
      // Materialereignisse klingen nach Material: Papier raschelt, Wachs
      // knackt, der Bogen gleitet — keine UI-Klicks im Ritual.
      if (phase === 'insert' || phase === 'open') {
        playRustleSound()
        triggerHaptic('light')
      } else if (phase === 'close') {
        playRustleSound()
        triggerHaptic('medium')
      } else if (phase === 'breakWax') {
        playCrackSound()
        triggerHaptic('heavy')
      } else if (phase === 'stamp') {
        playWaxPressSound()
        triggerHaptic('heavy')
      } else if (phase === 'pull') {
        playPaperReleaseSound()
        triggerHaptic('medium')
      }
    },
  })
  const { phase, progress, completed } = machine

  // ── Focus: the ritual is a modal surface ────────────────────────────────
  const sectionRef = useRef<HTMLElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const first = sectionRef.current?.querySelector<HTMLElement>('[data-ritual-autofocus]')
    ;(first ?? sectionRef.current)?.focus()
    return () => previousFocusRef.current?.focus()
  }, [])

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      if (skippable) {
        event.stopPropagation()
        machine.skip()
      }
      return
    }
    if (event.key !== 'Tab') return
    // Keep Tab inside the dialog: there is no page behind it.
    const focusable = sectionRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable || focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  // ── Gesture controller ─────────────────────────────────────────────────
  const activePointerRef = useRef<number | null>(null)
  const startYRef = useRef(0)
  const movedRef = useRef(0)
  const startProgressRef = useRef(0)
  const lastScratchXRef = useRef(0)
  const lastScratchYRef = useRef(0)
  const scratchStageRef = useRef(0)
  // Live gestures bind 1:1 to the pointer (no spring chasing the finger);
  // the spring only takes over on release for the settle.
  const [dragging, setDragging] = useState(false)

  const dragLayerActive = DRAG_DIRECTION[phase] !== undefined && !busy && !completed

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (busy || completed) return
    if (event.pointerType === 'mouse' && event.button !== 0) return

    activePointerRef.current = event.pointerId
    startYRef.current = event.clientY
    movedRef.current = 0
    const current = machine.getPhase()
    startProgressRef.current = current === 'done' ? 1 : machine.getProgress()[current]
    setDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId || busy || completed) return

    const current = machine.getPhase()
    const direction = DRAG_DIRECTION[current]
    if (!direction || current === 'done') return

    const delta = event.clientY - startYRef.current
    movedRef.current = Math.max(movedRef.current, Math.abs(delta))
    machine.updateGesture(
      current as Exclude<RitualPhase, 'done'>,
      startProgressRef.current + (direction * delta) / DRAG_TRAVEL_PX,
    )
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return

    activePointerRef.current = null
    setDragging(false)
    releaseCapture(event.currentTarget, event.pointerId)
    if (busy || completed) return

    if (movedRef.current < TAP_SLOP_PX) {
      // Reduzierte Bewegung: ein bewusster Tap schließt die Phase ab.
      // Sonst ist ein Tap nur ein Anstupsen — geöffnet wird mit der Hand.
      if (reducedMotion) machine.accessibleAdvance()
      else machine.tapAdvance()
      return
    }

    const current = machine.getPhase()
    if (current !== 'done' && DRAG_DIRECTION[current]) {
      machine.releaseGesture(current as Exclude<RitualPhase, 'done'>)
    }
  }

  // ── Wax-scratch controller (unlock, breakWax phase) ────────────────────
  const onWaxPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (busy || completed || machine.getPhase() !== 'breakWax') return
    if (event.pointerType === 'mouse' && event.button !== 0) return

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
    // Hektisches Schrubben zählt weniger: Schrittweite pro Event gedeckelt.
    const step = Math.min(Math.hypot(dx, dy), 24)
    movedRef.current += step

    const before = machine.getProgress().breakWax
    machine.updateGesture('breakWax', before + step / SCRATCH_TRAVEL_PX)

    // Das Wachs gibt hörbar in Stufen nach: Haarriss, Verzweigung, Bruch.
    const after = machine.getProgress().breakWax
    const stage = after >= 2 / 3 ? 2 : after >= 1 / 3 ? 1 : 0
    if (stage > scratchStageRef.current && after < 1) {
      scratchStageRef.current = stage
      playCrackSound()
      triggerHaptic('light')
    }
  }

  const onWaxPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== event.pointerId) return

    activePointerRef.current = null
    releaseCapture(event.currentTarget, event.pointerId)
    if (busy || completed || machine.getPhase() !== 'breakWax') return

    if (movedRef.current < TAP_SLOP_PX) {
      if (reducedMotion) machine.accessibleAdvance()
      else machine.tapAdvance()
    }
  }

  // ── Derived visual values (view = pure function of machine progress) ───
  const sealDate = useMemo(() => formatSealDate(deliveryDate, locale), [deliveryDate, locale])

  const insertProgress = mode === 'seal' ? progress.insert : 1
  const closeProgress = mode === 'seal' ? progress.close : 1 - progress.open
  const stamped = mode === 'seal' ? progress.stamp >= 1 : false
  const pullProgress = progress.pull
  const scratch = progress.breakWax
  const sealBroken = mode === 'unlock' && scratch >= 1

  // Flap: hinges around its top fold edge and opens TOWARD the viewer.
  // 0° = closed flat over the pocket; +OPEN_FLAP_ANGLE = fully open, leaning
  // toward the camera. The angle is deliberately kept below 90° so the flap
  // tip never rotates *past* the hinge — beyond 90° (in either direction) the
  // tip projects above the top edge and reads as a detached triangle floating
  // over the envelope. Staying under 90° keeps the fold line the topmost point
  // at all times, so the flap always looks physically attached.
  const OPEN_FLAP_ANGLE = 78
  const flapAngle = OPEN_FLAP_ANGLE * (1 - closeProgress)
  // The flap stays in front of the pocket for the whole arc and never crosses
  // edge-on, so there is no stacking swap and no artifact to fade over.
  // Closing deepens the flap's cast shadow; open it barely floats.
  const flapShadow = `drop-shadow(0 ${3 + closeProgress * 9}px ${5 + closeProgress * 9}px rgba(40,26,10,${(0.12 + closeProgress * 0.22).toFixed(3)}))`

  // Paper: slides between "held above the envelope" (negative translate,
  // rising out of the opening) and "resting inside" (0). Units are % of the
  // paper's own height; the pocket hides whatever is inside the envelope.
  // Unlock pulls slightly less far out so the letter never crowds the headline.
  const paperOut = mode === 'seal' ? 1 - insertProgress : pullProgress * 0.86
  // Unlock: after the flap opens, the paper peeks out slightly to invite pulling.
  const paperPeek = mode === 'unlock' && (phase === 'pull' || phase === 'open') ? (1 - closeProgress) * 7 : 0
  const paperTranslate = -(paperOut * 58) - paperPeek
  // The paper's shadow stretches and softens as it rises out of the envelope.
  const paperShadow = `0 ${-(4 + paperOut * 10)}px ${14 + paperOut * 14}px rgba(30,18,6,${(0.2 + paperOut * 0.16).toFixed(3)}), inset 0 0 0 1px rgba(120,94,58,.10)`

  const sealVisibleTarget = mode === 'seal' ? (stamped ? 1 : 0) : (sealBroken ? 0 : 1)
  const stampReady = phase === 'stamp' && !stamped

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
      ref={sectionRef}
      data-testid="time-key-ritual"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ritual-headline"
      aria-describedby="ritual-instruction"
      tabIndex={-1}
      dir={dir}
      onKeyDown={onKeyDown}
      className={`relative flex h-full w-full touch-none select-none flex-col items-center justify-center overflow-hidden outline-none ${className}`}
      style={{ backgroundColor: 'var(--ritual-bg)', color: 'var(--ritual-text)' }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at 50% 30%, rgba(255,244,220,.10), transparent 46%), linear-gradient(160deg, #26201a, #14100b 55%, #080604)',
        }}
      />

      {/* One live region for the phase pair: the visible headline and
          instruction change together and are announced once. */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {headline} {instruction}
      </div>

      <div className="relative z-10 grid h-full w-full max-w-5xl grid-rows-[auto_minmax(0,1fr)_auto] items-center justify-items-center gap-3 px-4 py-5 sm:gap-5 sm:px-5 sm:py-8">
        <header className="relative z-20 flex w-full max-w-3xl items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="mb-1 text-[10px] uppercase tracking-[0.16em] sm:mb-2 sm:text-xs" style={{ color: 'var(--ritual-text-muted)' }}>{t('ritualSealEyebrow')}</p>
            <h2 id="ritual-headline" className="text-2xl font-semibold leading-[1.02] sm:text-5xl">{headline}</h2>
          </div>
          <div className="shrink-0 rounded-full px-3 py-1.5 text-center font-serif text-[11px] font-semibold leading-tight shadow-md sm:px-4 sm:py-2 sm:text-sm" style={{ backgroundColor: 'rgba(244, 234, 215, 0.08)', color: 'rgba(244, 234, 215, 0.8)' }}>
            {sealDate}
          </div>
        </header>

        {/* ── The scene ─────────────────────────────────────────────────── */}
        <div className="grid h-full w-full min-h-0 place-items-center" style={{ containerType: 'size' }}>
          <div
            data-testid="letter-envelope-ritual"
            className="relative isolate w-[min(540px,88vw)]"
            style={{
              width: 'min(540px, 88cqw, 110cqh)',
              aspectRatio: '8 / 5',
              perspective: '1200px',
            }}
          >
            {/* Desk shadow */}
            <div className="absolute -bottom-[6%] left-[6%] h-[16%] w-[88%] rounded-[50%] bg-black/50 blur-2xl" />

            {/* Back panel */}
            <div
              className="absolute inset-0 z-[1] rounded-[10px]"
              style={{
                background: 'linear-gradient(165deg, #d9c49c 0%, #c4ab7d 55%, #ab905f 100%)',
                boxShadow: '0 24px 48px rgba(0,0,0,.45)',
              }}
            />

            {/* Interior — visible through the opening while the flap is up */}
            <div
              className="absolute inset-x-[2%] top-[2%] z-[1] h-[42%] rounded-t-[8px]"
              style={{ background: 'linear-gradient(180deg, #4a3a24 0%, #6b5638 60%, #8a7350 100%)' }}
            />

            {/* The letter paper */}
            <motion.div
              className="absolute left-[9%] top-[7%] z-[3] h-[88%] w-[82%] rounded-[5px] px-[6%] pt-[5%] text-start"
              style={{
                background: 'linear-gradient(180deg, #fdf7ea 0%, #f4e9d2 100%)',
                boxShadow: paperShadow,
              }}
              initial={false}
              animate={{ y: `${paperTranslate}%` }}
              transition={dragging ? { duration: 0 } : settle}
            >
              <p className="mb-[5%] truncate font-serif text-[clamp(13px,3.2cqw,19px)] italic" style={{ color: '#4a3428' }}>
                {t('ritualLetterGreeting')}
              </p>
              {[92, 78, 86, 64].map((w, i) => (
                <div
                  key={i}
                  className="mb-[4.5%] h-[3px] rounded-full"
                  style={{ width: `${w}%`, backgroundColor: 'rgba(93,72,44,.22)' }}
                />
              ))}
            </motion.div>

            {/* Front pocket — one coherent surface with a soft center seam */}
            <div
              className="absolute inset-0 z-[10] rounded-[10px] [clip-path:polygon(0_0,50%_56%,0_100%)]"
              style={{ background: 'linear-gradient(100deg, #ecdcba 0%, #d9c396 60%, #cbb17e 100%)' }}
            />
            <div
              className="absolute inset-0 z-[10] rounded-[10px] [clip-path:polygon(100%_0,50%_56%,100%_100%)]"
              style={{ background: 'linear-gradient(260deg, #ecdcba 0%, #d9c396 60%, #cbb17e 100%)' }}
            />
            <div
              className="absolute inset-0 z-[11] rounded-[10px] [clip-path:polygon(0_100%,50%_52%,100%_100%)]"
              style={{
                background: 'linear-gradient(180deg, #e6d4ad 0%, #d3bd8d 55%, #c1a672 100%)',
                filter: 'drop-shadow(0 -2px 3px rgba(74,52,30,.18))',
              }}
            />

            {/* Flap — hinges at the top fold, opens toward the viewer */}
            <motion.div
              data-testid="wax-stage"
              className="pointer-events-none absolute inset-0"
              style={{
                // Always in front of the pocket (z-10/11) yet under the wax
                // seal (z-30) — the flap leans toward the camera as it opens.
                zIndex: 20,
                transformOrigin: '50% 0%',
                transformStyle: 'preserve-3d',
              }}
              initial={false}
              animate={{ rotateX: flapAngle }}
              transition={dragging ? { duration: 0 } : { rotateX: settle }}
            >
              {/* A single flap face. Because the arc never passes edge-on, the
                  same outer surface is visible the whole time — no material or
                  stacking swap, so nothing can pop or detach mid-motion. */}
              <div
                className="absolute inset-0 rounded-t-[10px] [clip-path:polygon(0_0,100%_0,50%_58%)]"
                style={{
                  background: 'linear-gradient(180deg, #f2e3c2 0%, #e0cba0 45%, #cdb27f 100%)',
                  boxShadow: 'inset 0 2px 3px rgba(255,255,255,.35)',
                  filter: flapShadow,
                }}
              />
            </motion.div>

            {/* Fold-line shadow that deepens as the flap closes */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-[21] h-[7%] rounded-t-[10px]"
              style={{
                background: 'linear-gradient(180deg, rgba(60,40,16,.30), transparent)',
                opacity: closeProgress,
              }}
            />

            {/* Wax seal — sits on the flap tip */}
            <motion.div
              data-testid="date-wax-seal"
              className="pointer-events-none absolute left-1/2 top-[56%] z-[30] aspect-square w-[24%]"
              initial={false}
              animate={{
                // Centering lives here: framer owns the transform, so Tailwind's
                // -translate-x/y-1/2 classes would be silently overwritten.
                x: '-50%',
                y: '-50%',
                opacity: mode === 'unlock' && !sealBroken ? Math.max(0.3, 1 - scratch * 0.55) : sealVisibleTarget,
                scale: mode === 'seal'
                  ? (stamped ? (reducedMotion ? 1 : [0.4, 1.16, 0.94, 1]) : 0.4)
                  : 1,
              }}
              transition={mode === 'seal'
                ? (reducedMotion ? { duration: REDUCED_DURATION } : { duration: 0.55, ease: 'easeOut' })
                : { duration: reducedMotion ? REDUCED_DURATION : 0.45 }}
            >
              {/* Round shadow as its own layer — attached to the halves it
                  would be clipped into a square by their clip-paths. */}
              {!sealBroken && (
                <div className="absolute inset-[4%] translate-y-[10%] rounded-full bg-black/45 blur-md" />
              )}

              {/* Seal mode never breaks — render one solid seal. Unlock mode
                  renders two slightly overlapping halves so the broken seal
                  can fall apart without showing a seam while intact. */}
              {(mode === 'seal' ? [null] : [0, 1]).map((half) => (
                <motion.div
                  key={half ?? 'whole'}
                  className="absolute inset-0"
                  style={half === null ? undefined : {
                    clipPath: half === 0
                      ? 'polygon(0 0, 57% 0, 45% 100%, 0 100%)'
                      : 'polygon(55% 0, 100% 0, 100% 100%, 43% 100%)',
                  }}
                  initial={false}
                  animate={half !== null && sealBroken
                    ? { x: half === 0 ? '-38%' : '38%', y: '24%', rotate: half === 0 ? -24 : 20, opacity: 0 }
                    : { x: 0, y: 0, rotate: 0, opacity: 1 }}
                  transition={{ duration: reducedMotion ? REDUCED_DURATION : 0.45, ease: 'easeIn' }}
                >
                  <div
                    className="grid h-full w-full place-items-center text-center font-serif font-bold leading-tight"
                    style={{
                      color: '#f7e2d4',
                      fontSize: 'clamp(10px, 2.4cqw, 15px)',
                      background: 'radial-gradient(circle at 35% 22%, rgba(255,225,210,.55), transparent 20%), radial-gradient(circle at 68% 78%, rgba(20,0,3,.55), transparent 32%), radial-gradient(circle at 50% 50%, #c23440 0%, #9c1e2c 38%, #75121e 68%, #470a12 88%, #2a050a 100%)',
                      boxShadow: 'inset 4px 6px 10px rgba(255,210,195,.28), inset -8px -10px 14px rgba(15,0,2,.55)',
                      borderRadius: '46% 54% 50% 50% / 52% 46% 54% 48%',
                    }}
                  >
                    <span className="pointer-events-none absolute inset-[9%] rounded-full border-2 border-[#ffdccd]/30" />
                    <span className="pointer-events-none absolute inset-[20%] rounded-full border border-[#ffd2c2]/35" />
                    <span className="relative z-[2]">{sealDate}</span>
                  </div>
                </motion.div>
              ))}

              {/* Cracks that grow while scratching */}
              {mode === 'unlock' && !sealBroken && (
                <>
                  <span
                    className="absolute left-[16%] top-[48%] h-[3px] w-[68%] rounded-full bg-[#ffd9cb]/80"
                    style={{ transform: `rotate(${isRtl ? 17 : -17}deg) scaleX(${scratch})`, transformOrigin: isRtl ? 'right center' : 'left center' }}
                  />
                  <span
                    className="absolute left-[30%] top-[28%] h-[2px] w-[46%] rounded-full bg-[#ffd9cb]/60"
                    style={{ transform: `rotate(${isRtl ? -41 : 41}deg) scaleX(${Math.max(0, scratch - 0.3) / 0.7})`, transformOrigin: isRtl ? 'right center' : 'left center' }}
                  />
                  <span
                    className="absolute left-[22%] top-[66%] h-[2px] w-[40%] rounded-full bg-[#ffd9cb]/50"
                    style={{ transform: `rotate(${isRtl ? -9 : 9}deg) scaleX(${Math.max(0, scratch - 0.55) / 0.45})`, transformOrigin: isRtl ? 'right center' : 'left center' }}
                  />
                </>
              )}
            </motion.div>

            {/* Brass stamp — hovers, descends, presses, lifts away */}
            <AnimatePresence>
              {stampReady && (
                <motion.div
                  key="stamp-tool"
                  className="pointer-events-none absolute left-1/2 top-[56%] z-[35] w-[19%]"
                  initial={{ x: '-50%', y: '-150%', opacity: 0 }}
                  animate={{ x: '-50%', y: reducedMotion ? '-120%' : ['-128%', '-118%', '-128%'], opacity: 1 }}
                  exit={{ x: '-50%', y: '-58%', scaleY: [1, 0.9, 1], opacity: [1, 1, 0], transition: { duration: reducedMotion ? REDUCED_DURATION : 0.5, times: [0, 0.35, 1], ease: 'easeIn' } }}
                  transition={reducedMotion
                    ? { duration: REDUCED_DURATION }
                    : {
                        y: { duration: 1.6, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
                        opacity: { duration: 0.35 },
                      }}
                >
                  {/* Handle */}
                  <div className="mx-auto h-[58px] w-[22%] rounded-t-full rounded-b-[24%] sm:h-[72px]"
                    style={{ background: 'linear-gradient(90deg, #3e2a16 0%, #7a5731 30%, #a67c46 50%, #7a5731 72%, #35230f 100%)', boxShadow: '0 2px 4px rgba(0,0,0,.4)' }}
                  />
                  {/* Neck */}
                  <div className="mx-auto h-[8px] w-[34%]"
                    style={{ background: 'linear-gradient(90deg, #6e4d22 0%, #c99b52 50%, #5d3f1a 100%)' }}
                  />
                  {/* Die */}
                  <div className="mx-auto aspect-[2/0.62] w-full rounded-[50%]"
                    style={{
                      background: 'radial-gradient(ellipse at 50% 28%, #ecc478 0%, #c99b52 45%, #8e6428 80%, #6b4a1c 100%)',
                      boxShadow: '0 8px 14px rgba(0,0,0,.45), inset 0 -3px 6px rgba(60,38,10,.5), inset 0 2px 3px rgba(255,235,190,.5)',
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stamp target — a quiet dashed hint on the flap tip */}
            {stampReady && (
              <button
                type="button"
                data-testid="stamp-target"
                aria-label={t('ritualStampAria')}
                onClick={() => machine.tapAdvance()}
                className="absolute left-1/2 top-[56%] z-[45] aspect-square w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform active:scale-95"
                style={{ border: '2px dashed rgba(190,60,70,.5)', background: 'rgba(150,30,42,.08)' }}
              />
            )}

            {/* Wax scratch target */}
            {mode === 'unlock' && phase === 'breakWax' && (
              <button
                type="button"
                data-testid="wax-break-target"
                aria-label={t('ritualBreakWaxAria')}
                className="absolute left-1/2 top-[56%] z-[45] aspect-square w-[36%] -translate-x-1/2 -translate-y-1/2 rounded-full"
                onPointerDown={onWaxPointerDown}
                onPointerMove={onWaxPointerMove}
                onPointerUp={onWaxPointerUp}
                onPointerCancel={onWaxPointerUp}
                onClick={(event) => {
                  // Keyboard activation (Enter/Space) reports detail 0; pointer
                  // taps already went through the pointer handlers above.
                  if (event.detail !== 0) return
                  if (reducedMotion) machine.accessibleAdvance()
                  else machine.tapAdvance()
                }}
              >
                <span
                  className="absolute left-1/2 top-1/2 h-1.5 w-[55%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f8eadc]/50 shadow-[0_0_14px_rgba(255,226,215,.35)]"
                  style={{
                    transform: `translate(-50%,-50%) rotate(${isRtl ? 26 - scratch * 50 : -26 + scratch * 50}deg)`,
                    opacity: 0.3 + scratch * 0.5,
                  }}
                />
              </button>
            )}

            {/* Drag surface for insert / close / open / pull */}
            <div
              data-testid="key-stage"
              className={`absolute left-0 top-[-46%] z-[40] h-[160%] w-full ${dragLayerActive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            />
          </div>
        </div>

        <footer className="relative z-20 grid w-full max-w-3xl justify-items-center gap-4 text-center">
          <div
            className="h-1.5 w-[min(520px,88vw)] overflow-hidden rounded-full"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
            role="progressbar"
            aria-label={t('ritualSealEyebrow')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(machine.overallProgress * 100)}
          >
            <div
              className="h-full rounded-full transition-[width] duration-200 ease-out"
              style={{
                backgroundImage: 'linear-gradient(to right, var(--ritual-progress-light), var(--ritual-progress-dark))',
                width: `${machine.overallProgress * 100}%`,
              }}
            />
          </div>
          <p id="ritual-instruction" className="min-h-6 px-2 text-sm leading-snug text-[#f2eadb]/90 sm:text-base">{instruction}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!completed && (
              // Keyboard/switch path: the drag gestures stay the primary
              // interaction, but every phase can also be completed with one
              // deliberate Enter/Space activation (WCAG 2.1.1, 2.5.7).
              <button
                type="button"
                data-testid="ritual-accessible-advance"
                data-ritual-autofocus
                onClick={() => machine.accessibleAdvance()}
                disabled={busy}
                className="rounded-full border border-[#f4ead7]/40 px-5 py-2 text-sm font-semibold text-[#f4ead7] transition hover:bg-[#f4ead7]/10 focus-visible:outline-[#f4ead7] disabled:opacity-40"
              >
                {t('ritualContinue')}
              </button>
            )}
            {skippable && !completed && (
              <button
                type="button"
                data-testid="ritual-skip"
                onClick={() => machine.skip()}
                className="rounded-full px-4 py-2 text-sm font-medium text-[#f4ead7]/60 underline-offset-4 transition hover:text-[#f4ead7] hover:underline focus-visible:outline-[#f4ead7]"
              >
                {t('ritualSkip')}
              </button>
            )}
          </div>
          {completed && (
            <motion.div
              className="grid h-16 w-16 place-items-center rounded-full border border-[#d4a574]/40 bg-[#d4a574]/10"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={settle}
            >
              <Check className="h-8 w-8 text-[#e8bd5a]" />
            </motion.div>
          )}
        </footer>
      </div>
    </section>
  )
}
