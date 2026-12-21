'use client'

/**
 * TimeKeyRitual — the staged letter / envelope / wax-seal experience.
 *
 * Visual model (one physically coherent scene):
 * - The envelope is layered like a real one: back panel → interior slot →
 *   the letter paper → front pocket → flap → wax seal. The paper slides
 *   INTO the pocket, never behind translucent layers.
 * - The flap hinges at the top fold. Opening it lifts the face toward the
 *   camera (0° → −90°, front layer), then folds over the top edge and hangs
 *   behind the envelope (−90° → −152°, back layer, inner face). The layer
 *   swap happens exactly edge-on, where nothing is visible.
 * - Sealing: a brass stamp hovers over the flap tip, descends on press,
 *   and the wax blooms beneath it. Unlocking: the wax is actually rubbed
 *   away under the finger (an SVG mask erodes along the scratch path,
 *   crumbs fall, cracks grow from the path); at the break the seal splits
 *   into shards that fall away.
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

/** The flap arc: lift to edge-on, then fold back over the top edge. */
const FLAP_EDGE_ON_AT = 90 / 152
const FLAP_MAX_ANGLE = 152

/** Drag direction per phase: +1 = downward drag advances, -1 = upward. */
const DRAG_DIRECTION: Partial<Record<RitualPhase, 1 | -1>> = {
  insert: 1,
  close: 1,
  open: -1,
  pull: -1,
}

const spring = { type: 'spring' as const, stiffness: 320, damping: 32 }
const STRONG_EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]

function formatSealDate(dateValue: string | undefined, locale: string) {
  // delivery_date may arrive as a plain day (YYYY-MM-DD) or a full
  // timestamp; appending a time to a timestamp yields an invalid date.
  const date = dateValue
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateValue) ? `${dateValue}T12:00:00` : dateValue)
    : new Date()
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

// ── Wax geometry ─────────────────────────────────────────────────────────
// The seal lives in its own 100×100 user space. The blob outline is a
// slightly irregular circle, like wax pressed under a die and cooled.
const WAX_BLOB =
  'M50 3.5 C71 2 93.5 16 96 42 C98.5 68 80 95.5 52 96.5 C27 97.5 6 79 4.5 53 C3 27 25 4.5 50 3.5 Z'

/** Coarse 8×8 damage grid: scratching the same line again wears less. */
const WAX_GRID = 8

/** The seal gives along these two ragged seams; the same lines are the
 *  visible cracks while scratching and the shard borders at the break. */
const WAX_SEAM_A: Array<[number, number]> = [[-6, 24], [14, 20], [26, 32], [22, 48], [36, 60], [30, 78], [38, 92], [30, 106]]
const WAX_SEAM_B: Array<[number, number]> = [[106, 14], [86, 26], [74, 20], [60, 34], [66, 48], [52, 60], [58, 76], [46, 88], [42, 106]]

function polylinePath(points: Array<[number, number]>) {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
}

function polylineLength(points: Array<[number, number]>) {
  let length = 0
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  return length
}

/** Wax crumbs fly off the scratch edge and fall under gravity. */
function spawnCrumbs(layer: HTMLDivElement | null, x: number, y: number, count: number) {
  if (!layer) return
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span')
    const size = 1.5 + Math.random() * 3.5
    el.style.cssText = `position:absolute;left:${x}%;top:${y}%;width:${size.toFixed(1)}px;height:${(size * (0.6 + Math.random() * 0.8)).toFixed(1)}px;border-radius:${Math.random() > 0.5 ? '50%' : '1.5px'};background:${Math.random() > 0.35 ? '#a42632' : '#701320'};pointer-events:none;will-change:transform,opacity;`
    layer.appendChild(el)
    const dx = (Math.random() - 0.5) * 56
    const dy = 26 + Math.random() * 64
    const rot = (Math.random() - 0.5) * 380
    const anim = el.animate(
      [
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${(dx * 0.55).toFixed(1)}px, ${(dy * 0.5).toFixed(1)}px) rotate(${(rot * 0.55).toFixed(0)}deg)`, opacity: 0.85, offset: 0.5 },
        { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(0)}deg)`, opacity: 0 },
      ],
      { duration: 520 + Math.random() * 460, easing: 'cubic-bezier(.45,0,.9,.5)' },
    )
    anim.onfinish = () => el.remove()
  }
}

/** The triangular flap face, drawn as an SVG so its tip can flex. */
function FlapFace({ inner, bend }: { inner: boolean; bend: number }) {
  const tip = 290 + bend
  return (
    <svg viewBox="0 0 800 500" className="block h-full w-full" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={inner ? 'flapInner' : 'flapOuter'} x1="0" y1="0" x2="0" y2="1">
          {inner ? (
            <>
              <stop offset="0" stopColor="#f7ecd4" />
              <stop offset="0.55" stopColor="#ead8b4" />
              <stop offset="1" stopColor="#dcc59a" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#f4e6c6" />
              <stop offset="0.5" stopColor="#e2cea4" />
              <stop offset="1" stopColor="#cfb481" />
            </>
          )}
        </linearGradient>
        <linearGradient id={inner ? 'flapInnerShade' : 'flapOuterShade'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c2810" stopOpacity="0" />
          <stop offset="0.7" stopColor="#3c2810" stopOpacity="0.06" />
          <stop offset="1" stopColor="#3c2810" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <path d={`M0 0 L800 0 L432 ${(tip - 8).toFixed(1)} Q400 ${tip.toFixed(1)} 368 ${(tip - 8).toFixed(1)} Z`} fill={`url(#${inner ? 'flapInner' : 'flapOuter'})`} />
      <path d={`M0 0 L800 0 L432 ${(tip - 8).toFixed(1)} Q400 ${tip.toFixed(1)} 368 ${(tip - 8).toFixed(1)} Z`} fill={`url(#${inner ? 'flapInnerShade' : 'flapOuterShade'})`} />
      {inner && (
        // Gum line along the folded edge, the giveaway of an opened envelope.
        <path
          d={`M14 14 L396 ${(tip - 16).toFixed(1)} L786 14`}
          stroke="#c9ae7e"
          strokeOpacity="0.55"
          strokeWidth="3"
          strokeDasharray="7 6"
          fill="none"
        />
      )}
      {!inner && (
        <path d="M0 1.5 L800 1.5" stroke="#fff6e2" strokeOpacity="0.5" strokeWidth="3" />
      )}
    </svg>
  )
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
  const scratchPathRef = useRef<SVGPathElement | null>(null)
  const wearPathRef = useRef<SVGPathElement | null>(null)
  const crumbLayerRef = useRef<HTMLDivElement | null>(null)
  const sealRef = useRef<HTMLDivElement | null>(null)
  const damageRef = useRef<Float32Array>(new Float32Array(WAX_GRID * WAX_GRID))

  const addScratchSegment = (x0: number, y0: number, x1: number, y1: number, width: number) => {
    const scratch = scratchPathRef.current
    const wear = wearPathRef.current
    if (!scratch || !wear) return
    const d = `${scratch.getAttribute('d') ?? ''} L${x1.toFixed(1)} ${y1.toFixed(1)}`
    if (!scratch.getAttribute('d')) {
      scratch.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}`)
    } else {
      scratch.setAttribute('d', d)
    }
    wear.setAttribute('d', scratch.getAttribute('d') ?? '')
    scratch.setAttribute('stroke-width', width.toFixed(1))
    wear.setAttribute('stroke-width', (width + 7).toFixed(1))
  }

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

    const seal = sealRef.current
    if (!seal) return
    const rect = seal.getBoundingClientRect()

    const dx = event.clientX - lastScratchXRef.current
    const dy = event.clientY - lastScratchYRef.current
    lastScratchXRef.current = event.clientX
    lastScratchYRef.current = event.clientY
    // Hektisches Schrubben zählt weniger: Schrittweite pro Event gedeckelt.
    const step = Math.min(Math.hypot(dx, dy), 24)
    if (step < 0.5) return

    // Seal-local coordinates (0–100) so the mask matches the drawing.
    const toLocal = (clientX: number, clientY: number): [number, number] => [
      ((clientX - rect.left) / rect.width) * 100,
      ((clientY - rect.top) / rect.height) * 100,
    ]
    const [x0, y0] = toLocal(event.clientX - dx, event.clientY - dy)
    const [x1, y1] = toLocal(event.clientX, event.clientY)

    // Area novelty: cells already worn down count less than fresh wax.
    const samples = Math.max(2, Math.ceil(step / 3))
    let fresh = 0
    for (let i = 1; i <= samples; i++) {
      const sx = x0 + ((x1 - x0) * i) / samples
      const sy = y0 + ((y1 - y0) * i) / samples
      const cx = Math.max(0, Math.min(WAX_GRID - 1, Math.floor((sx / 100) * WAX_GRID)))
      const cy = Math.max(0, Math.min(WAX_GRID - 1, Math.floor((sy / 100) * WAX_GRID)))
      const index = cy * WAX_GRID + cx
      if (damageRef.current[index] < 0.5) fresh++
      damageRef.current[index] = Math.min(1, damageRef.current[index] + 0.06)
    }
    const novelty = fresh / samples
    const increment = (step / SCRATCH_TRAVEL_PX) * (0.35 + 0.65 * novelty)

    const before = machine.getProgress().breakWax
    machine.updateGesture('breakWax', before + increment)

    // The wax wears exactly where the finger went.
    const width = 6.5 + Math.random() * 2.5
    addScratchSegment(x0, y0, x1, y1, width)
    if (!reducedMotion && Math.random() < 0.45) {
      spawnCrumbs(crumbLayerRef.current, x1, y1, 1)
    }

    // The wax gives in stages: hairline, branching, break.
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

  // Falling wax shards: imperative WAAPI so the break costs no React render.
  const shardsRef = useRef<SVGGElement | null>(null)
  const sealBrokenRef = useRef(false)
  const sealBrokenNow = mode === 'unlock' && progress.breakWax >= 1
  useEffect(() => {
    if (!sealBrokenNow) {
      sealBrokenRef.current = false
      return
    }
    if (sealBrokenRef.current) return
    sealBrokenRef.current = true
    const group = shardsRef.current
    if (!group) return
    const shards = Array.from(group.querySelectorAll<SVGGElement>('[data-shard]'))
    shards.forEach((shard, index) => {
      const dx = (index % 2 === 0 ? -1 : 1) * (10 + Math.random() * 26)
      const dy = 34 + Math.random() * 54
      const rot = (index % 2 === 0 ? -1 : 1) * (18 + Math.random() * 46)
      shard.animate(
        [
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, opacity: 0 },
        ],
        reducedMotion
          ? { duration: 180, easing: 'ease-out', fill: 'forwards' }
          : { duration: 560 + Math.random() * 260, easing: 'cubic-bezier(.5,0,.95,.45)', fill: 'forwards' },
      )
    })
  }, [sealBrokenNow, reducedMotion])

  // ── Derived visual values (view = pure function of machine progress) ───
  const sealDate = useMemo(() => formatSealDate(deliveryDate, locale), [deliveryDate, locale])

  const insertProgress = mode === 'seal' ? progress.insert : 1
  const closeProgress = mode === 'seal' ? progress.close : 1 - progress.open
  const stamped = mode === 'seal' ? progress.stamp >= 1 : false
  const pullProgress = progress.pull
  const scratch = progress.breakWax
  const sealBroken = mode === 'unlock' && scratch >= 1

  // Flap: hinges at the top fold, lifts toward the camera, then folds over
  // the top edge and hangs behind the envelope (inner face toward us).
  const flapTravel = mode === 'seal' ? 1 - progress.close : progress.open
  const flapAngle = FLAP_MAX_ANGLE * flapTravel
  const flapBend = Math.sin(flapTravel * Math.PI) * 8
  const flapFront = flapAngle < 90
  const frontAngle = Math.min(flapAngle, 90)
  const backAngle = Math.max(flapAngle, 90)
  // Opening the flap lays it flat behind the envelope; closing drops it
  // onto the pocket. The cast shadow follows the face.
  const flapShadow = `drop-shadow(0 ${3 + (1 - flapTravel) * 9}px ${5 + (1 - flapTravel) * 9}px rgba(40,26,10,${(0.12 + (1 - flapTravel) * 0.22).toFixed(3)}))`
  // The envelope tips back a hair while the flap is being pulled open.
  const tilt = reducedMotion ? 0 : Math.sin(flapTravel * Math.PI) * 1.6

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
          <div data-testid="seal-date-chip" className="shrink-0 rounded-full px-3 py-1.5 text-center font-serif text-[11px] font-semibold leading-tight shadow-md sm:px-4 sm:py-2 sm:text-sm" style={{ backgroundColor: 'rgba(244, 234, 215, 0.08)', color: 'rgba(244, 234, 215, 0.8)' }}>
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

            <motion.div
              className="absolute inset-0"
              initial={false}
              animate={{ rotateX: -tilt, rotateZ: tilt * 0.22 }}
              transition={dragging ? { duration: 0 } : settle}
            >
              {/* Back panel */}
              <div
                className="absolute inset-0 z-[1] rounded-[10px]"
                style={{
                  background: 'linear-gradient(165deg, #d9c49c 0%, #c4ab7d 55%, #ab905f 100%)',
                  boxShadow: '0 24px 48px rgba(0,0,0,.45)',
                }}
              />

              {/* Interior lining, from the top fold down to the pocket edge.
                  Warm kraft, not a black hole: the strips beside the letter
                  must read as the inside of the envelope. */}
              <div
                className="absolute inset-x-0 top-0 z-[1] h-[54%] rounded-t-[10px]"
                style={{
                  background: 'linear-gradient(180deg, #755c35 0%, #8f7245 48%, #ab8a57 100%)',
                  boxShadow: 'inset 0 14px 22px rgba(30,18,6,.30), inset 0 -10px 18px rgba(30,18,6,.12)',
                }}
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

              {/* Envelope front above the pocket while the flap is closed: the
                  side panels beside the flap. Opaque paper so the letter never
                  shows through; it dissolves exactly as the flap opens and
                  reveals the lining. */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-[54%] rounded-t-[10px]"
                style={{
                  background: 'linear-gradient(180deg, #eddbb6 0%, #e0caa0 60%, #d4bd92 100%)',
                  opacity: 1 - flapTravel,
                }}
              />

              {/* Front pocket: one opaque panel with a straight top edge. The
                  letter slides behind it and only emerges above it. */}
              <div
                className="absolute inset-x-0 bottom-0 top-[54%] z-[10] overflow-hidden rounded-b-[10px]"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,248,230,.10) 0%, rgba(255,248,230,0) 46%, rgba(74,50,22,.05) 54%, rgba(74,50,22,.10) 100%), linear-gradient(180deg, #e6d4ad 0%, #d3bd8d 55%, #c1a672 100%)',
                  boxShadow:
                    'inset 0 2px 0 rgba(255,246,226,.55), 0 -8px 16px rgba(30,18,6,.18), 0 14px 28px rgba(0,0,0,.28)',
                }}
              >
                {/* Fold seams inside the pocket only: the side panels meet the
                    bottom panel. Pure decoration, the letter never shows
                    through. viewBox matches the panel's 8/5 envelope aspect. */}
                <svg
                  viewBox="0 0 800 230"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <path d="M0 230 L400 96" stroke="#5f4526" strokeOpacity="0.18" strokeWidth="2" />
                  <path d="M800 230 L400 96" stroke="#5f4526" strokeOpacity="0.18" strokeWidth="2" />
                </svg>
              </div>

              {/* Flap folded back behind the envelope (inner face toward us).
                  Starts exactly edge-on (90°) and hangs up/back from there.
                  The perspective lives on a plain wrapper so the layers stay
                  in z-index order instead of being re-sorted by a 3D context. */}
              <div className="pointer-events-none absolute inset-0 z-0" style={{ perspective: '1200px' }}>
                <motion.div
                  className="absolute inset-0"
                  style={{
                    transformOrigin: '50% 0%',
                    filter: flapShadow,
                  }}
                  initial={false}
                  animate={{ rotateX: -backAngle }}
                  transition={dragging ? { duration: 0 } : { rotateX: settle }}
                >
                  <FlapFace inner bend={flapBend} />
                </motion.div>
              </div>

              {/* Flap in front while it lifts toward the camera (0° → 90°). At
                  90° it is edge-on; past that the sliver would still paint a
                  wavy strip with shadow over the letter, so hide it. */}
              <div
                className="pointer-events-none absolute inset-0 z-[20]"
                style={{ perspective: '1200px', visibility: flapFront ? 'visible' : 'hidden' }}
              >
                <motion.div
                  data-testid="wax-stage"
                  className="absolute inset-0"
                  style={{ transformOrigin: '50% 0%' }}
                  initial={false}
                  animate={{ rotateX: -frontAngle }}
                  transition={dragging ? { duration: 0 } : { rotateX: settle }}
                >
                  <div className="h-full w-full" style={{ filter: flapShadow, backfaceVisibility: 'hidden' }}>
                    <FlapFace inner={false} bend={flapBend} />
                  </div>
                </motion.div>
              </div>

              {/* Fold-line shadow that deepens as the flap closes */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-[21] h-[7%] rounded-t-[10px]"
                style={{
                  background: 'linear-gradient(180deg, rgba(60,40,16,.30), transparent)',
                  opacity: 1 - flapTravel,
                }}
              />

              {/* Wax seal — sits on the flap tip */}
              <motion.div
                ref={sealRef}
                data-testid="date-wax-seal"
                className="absolute left-1/2 top-[56%] z-[30] aspect-square w-[24%] -translate-x-1/2 -translate-y-1/2"
                initial={false}
                animate={{
                  // Centering lives here: framer owns the transform, so Tailwind's
                  // -translate-x/y-1/2 classes would be silently overwritten.
                  x: '-50%',
                  y: '-50%',
                  opacity: mode === 'seal' ? sealVisibleTarget : 1,
                  scale: mode === 'seal'
                    ? (stamped ? (reducedMotion ? 1 : [0.4, 1.16, 0.94, 1]) : 0.4)
                    : 1,
                }}
                transition={mode === 'seal'
                  ? (reducedMotion ? { duration: REDUCED_DURATION } : { duration: 0.55, ease: 'easeOut' })
                  : { duration: reducedMotion ? REDUCED_DURATION : 0.3 }}
              >
                <div ref={crumbLayerRef} className="pointer-events-none absolute inset-0 z-[2]" />

                {/* The wax itself, masked by the scratch path. */}
                <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" style={{ filter: 'drop-shadow(0 3px 3px rgba(0,0,0,.45))' }} aria-hidden="true">
                  <defs>
                    <radialGradient id="waxBase" cx="0.35" cy="0.22" r="0.9">
                      <stop offset="0" stopColor="#d5485a" />
                      <stop offset="0.35" stopColor="#b32a3a" />
                      <stop offset="0.68" stopColor="#8c1826" />
                      <stop offset="0.9" stopColor="#5c0d16" />
                      <stop offset="1" stopColor="#3a060c" />
                    </radialGradient>
                    <radialGradient id="waxGloss" cx="0.32" cy="0.2" r="0.5">
                      <stop offset="0" stopColor="#ffe2d6" stopOpacity="0.75" />
                      <stop offset="0.55" stopColor="#ffd0c2" stopOpacity="0.18" />
                      <stop offset="1" stopColor="#ffd0c2" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="waxDepth" cx="0.7" cy="0.85" r="0.7">
                      <stop offset="0" stopColor="#1c0205" stopOpacity="0.6" />
                      <stop offset="1" stopColor="#1c0205" stopOpacity="0" />
                    </radialGradient>
                    <pattern id="waxGrain" width="3.2" height="3.2" patternUnits="userSpaceOnUse">
                      <circle cx="0.8" cy="0.9" r="0.38" fill="#ffe6da" fillOpacity="0.4" />
                      <circle cx="2.4" cy="2.3" r="0.3" fill="#2a0207" fillOpacity="0.5" />
                    </pattern>
                    <mask id="waxScratchMask" maskUnits="userSpaceOnUse" x="-30" y="-30" width="160" height="160">
                      <rect x="-30" y="-30" width="160" height="160" fill="#fff" />
                      <path ref={scratchPathRef} fill="none" stroke="#000" strokeLinecap="round" strokeLinejoin="round" strokeWidth="10" />
                    </mask>
                    <clipPath id="waxBlobClip">
                      <path d={WAX_BLOB} />
                    </clipPath>
                    <clipPath id="waxShardA"><path d={`M-10 110 ${[...WAX_SEAM_A].reverse().map(([x, y]) => `L${x} ${y}`).join(' ')} L-10 -10 Z`} /></clipPath>
                    <clipPath id="waxShardB"><path d={`${polylinePath(WAX_SEAM_A)} L110 110 ${[...WAX_SEAM_B].reverse().map(([x, y]) => `L${x} ${y}`).join(' ')} L-10 -10 Z`} /></clipPath>
                    <clipPath id="waxShardC"><path d={`M110 -10 ${WAX_SEAM_B.map(([x, y]) => `L${x} ${y}`).join(' ')} L110 110 Z`} /></clipPath>
                  </defs>

                  <g opacity={sealBroken ? 0 : 1}>
                  <g id="waxBody" mask="url(#waxScratchMask)">
                    {/* Worn rim around the scratch: wax that is crushed, not gone. */}
                    <path ref={wearPathRef} fill="none" stroke="#5a0a12" strokeOpacity="0.35" strokeLinecap="round" strokeLinejoin="round" strokeWidth="14" clipPath="url(#waxBlobClip)" />
                    <g clipPath="url(#waxBlobClip)">
                      <path d={WAX_BLOB} fill="url(#waxBase)" />
                      <path d={WAX_BLOB} fill="url(#waxDepth)" />
                      <ellipse cx="38" cy="24" rx="26" ry="16" fill="url(#waxGloss)" opacity={1 - scratch * 0.85} />
                      <ellipse cx="64" cy="74" rx="24" ry="18" fill="#1c0205" opacity="0.18" />
                      {/* The die's ring impression */}
                      <ellipse cx="50" cy="50" rx="32" ry="32" fill="none" stroke="#ffd9cb" strokeOpacity={0.24 - scratch * 0.12} strokeWidth="1.4" />
                      <ellipse cx="50" cy="50" rx="22" ry="22" fill="none" stroke="#ffd2c2" strokeOpacity={0.3 - scratch * 0.16} strokeWidth="0.8" />

                      {/* Roughened surface as the wax is worn: grain rises. */}
                      <path d={WAX_BLOB} fill="url(#waxGrain)" opacity={0.06 + scratch * 0.5} />

                      {/* The seams give while the wax is rubbed away: they are
                          exactly the lines the seal later breaks along. */}
                      {[
                        { points: WAX_SEAM_A, threshold: 0.25 },
                        { points: WAX_SEAM_B, threshold: 0.55 },
                      ].map((seam, index) => {
                        const length = polylineLength(seam.points)
                        const extension = Math.max(0, Math.min(1, (scratch - seam.threshold) / (1 - seam.threshold)))
                        const d = polylinePath(seam.points)
                        return (
                          <g key={index} opacity={extension > 0 ? 1 : 0}>
                            <path
                              d={d}
                              fill="none"
                              stroke="#3d060c"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeDasharray={length}
                              strokeDashoffset={length * (1 - extension)}
                            />
                            <path
                              d={d}
                              fill="none"
                              stroke="#ffd9cb"
                              strokeOpacity="0.5"
                              strokeWidth="0.6"
                              strokeLinecap="round"
                              strokeDasharray={length}
                              strokeDashoffset={length * (1 - extension) - 1}
                            />
                          </g>
                        )
                      })}

                      <text
                        x="50"
                        y="54.5"
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="700"
                        fontFamily="Georgia, 'Times New Roman', serif"
                        fill="#f7e2d4"
                        letterSpacing="0.4"
                      >
                        {sealDate}
                      </text>
                    </g>
                  </g>
                  </g>

                  {/* Break: three irregular shards fall away with gravity.
                      They only exist in the instant after the seal gives. */}
                  {sealBroken && (
                    <g ref={shardsRef} style={{ transformBox: 'view-box', transformOrigin: '50px 50px' }}>
                      {['waxShardA', 'waxShardB', 'waxShardC'].map((clip) => (
                        <g key={clip} data-shard style={{ transformBox: 'view-box', transformOrigin: '50px 50px' }}>
                          <g clipPath={`url(#${clip})`}>
                            <use href="#waxBody" />
                          </g>
                        </g>
                      ))}
                    </g>
                  )}
                </svg>
              </motion.div>

              {/* Brass stamp — hovers, descends, presses, lifts away */}
              <AnimatePresence>
                {stampReady && (
                  <motion.div
                    key="stamp-tool"
                    className="pointer-events-none absolute left-1/2 top-[56%] z-[35] w-[19%]"
                    initial={{ x: '-50%', y: '-150%', opacity: 0 }}
                    animate={{ x: '-50%', y: reducedMotion ? '-120%' : ['-128%', '-118%', '-128%'], opacity: 1 }}
                    exit={{ x: '-50%', y: '-58%', scaleY: [1, 0.9, 1], opacity: [1, 1, 0], transition: { duration: reducedMotion ? REDUCED_DURATION : 0.5, times: [0, 0.35, 1], ease: STRONG_EASE_OUT } }}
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
                  {/* A breathing ring: "rub here", without painting over the wax. */}
                  <span
                    className="absolute left-1/2 top-1/2 aspect-square w-[74%] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full border border-[#f8eadc]/25"
                    style={{ opacity: 0.45 + scratch * 0.45 }}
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
            </motion.div>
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
              className="h-full w-full rounded-full"
              style={{
                backgroundImage: `linear-gradient(to ${isRtl ? 'left' : 'right'}, var(--ritual-progress-light), var(--ritual-progress-dark))`,
                transformOrigin: isRtl ? 'right center' : 'left center',
                transform: `scaleX(${machine.overallProgress})`,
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
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#f4ead7]/40 px-5 py-2 text-sm font-semibold text-[#f4ead7] transition-transform duration-150 active:scale-[0.97] [@media(hover:hover)]:hover:bg-[#f4ead7]/10 focus-visible:outline-[#f4ead7] disabled:opacity-40"
              >
                {t('ritualContinue')}
              </button>
            )}
            {skippable && !completed && (
              <button
                type="button"
                data-testid="ritual-skip"
                onClick={() => machine.skip()}
                className="inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm font-medium text-[#f4ead7]/60 underline-offset-4 transition-transform duration-150 active:scale-[0.97] [@media(hover:hover)]:hover:text-[#f4ead7] [@media(hover:hover)]:hover:underline focus-visible:outline-[#f4ead7]"
              >
                {t('ritualSkip')}
              </button>
            )}
          </div>
          {completed && (
            <motion.div
              className="grid h-16 w-16 place-items-center rounded-full border border-[#d4a574]/40 bg-[#d4a574]/10"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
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
