'use client'

/**
 * Ritual state machine — the single source of truth for the letter /
 * envelope / wax-seal experience.
 *
 * The ritual is a strict, linear sequence of phases. Every phase owns one
 * gesture whose progress runs 0 → 1 ("this phase's motion is complete"):
 *
 *   seal:    insert (letter slides in) → close (flap folds down)
 *            → stamp (wax pressed on)  → done
 *   unlock:  breakWax (seal scratched off) → open (flap folds up)
 *            → pull (letter slides out)    → done
 *
 * Rules enforced here, so the view can stay dumb:
 * - Only the active phase's progress can change; everything else is frozen.
 * - A phase completes exactly once; the advance to the next phase is
 *   scheduled with a tracked timeout that is cancelled on unmount.
 * - On gesture release, progress past SNAP_THRESHOLD completes the phase,
 *   otherwise it snaps back to 0 — the same rule for every drag phase.
 * - `done` fires onComplete exactly once, after the settle delay.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type RitualMode = 'seal' | 'unlock'
export type RitualPhase = 'insert' | 'close' | 'stamp' | 'breakWax' | 'open' | 'pull' | 'done'

const SEQUENCES: Record<RitualMode, RitualPhase[]> = {
  seal: ['insert', 'close', 'stamp', 'done'],
  unlock: ['breakWax', 'open', 'pull', 'done'],
}

/** Drag progress at release that counts as "meant it" and completes the phase. */
export const SNAP_THRESHOLD = 0.35
/** Path length (px) of scratching that fully loosens the wax seal. */
export const SCRATCH_TRAVEL_PX = 170
/** Scratch progress added per tap, for users who tap instead of scrubbing. */
export const SCRATCH_TAP_STEP = 0.36

/** Pause between a completed phase and the next one becoming active. */
const PHASE_SETTLE_MS: Partial<Record<RitualPhase, number>> = {
  stamp: 760,
  breakWax: 180,
  pull: 260,
}
/** Pause on `done` before onComplete hands control back to the page. */
const DONE_SETTLE_MS = 650

export type RitualProgress = Record<Exclude<RitualPhase, 'done'>, number>

function initialProgress(): RitualProgress {
  return { insert: 0, close: 0, stamp: 0, breakWax: 0, open: 0, pull: 0 }
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

interface RitualMachineOptions {
  mode: RitualMode
  onComplete: () => void
  /** Fired when a phase's gesture completes (sound/haptic hooks live outside). */
  onPhaseComplete?: (phase: RitualPhase) => void
  /** While busy the machine ignores all input. */
  busy?: boolean
}

export function useRitualMachine({ mode, onComplete, onPhaseComplete, busy = false }: RitualMachineOptions) {
  const sequence = SEQUENCES[mode]
  const [phase, setPhase] = useState<RitualPhase>(sequence[0])
  const [progress, setProgress] = useState<RitualProgress>(initialProgress)
  const [completed, setCompleted] = useState(false)

  // Refs mirror state so pointer events (which arrive faster than renders)
  // and timeouts always see the latest values.
  const phaseRef = useRef(phase)
  const progressRef = useRef(progress)
  const completedRef = useRef(completed)
  const busyRef = useRef(busy)
  const timeoutsRef = useRef<number[]>([])
  const onCompleteRef = useRef(onComplete)
  const onPhaseCompleteRef = useRef(onPhaseComplete)
  phaseRef.current = phase
  progressRef.current = progress
  completedRef.current = completed
  busyRef.current = busy
  onCompleteRef.current = onComplete
  onPhaseCompleteRef.current = onPhaseComplete

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timeoutsRef.current.push(id)
  }, [])

  // Reset fully when the mode changes; cancel everything on unmount.
  useEffect(() => {
    setPhase(SEQUENCES[mode][0])
    setProgress(initialProgress())
    setCompleted(false)
    return () => {
      timeoutsRef.current.forEach(window.clearTimeout)
      timeoutsRef.current = []
    }
  }, [mode])

  const writeProgress = useCallback((key: Exclude<RitualPhase, 'done'>, value: number) => {
    const next = { ...progressRef.current, [key]: clamp01(value) }
    progressRef.current = next
    setProgress(next)
  }, [])

  /** Advance to the phase after `from`; fires onComplete once on `done`. */
  const advanceFrom = useCallback((from: RitualPhase) => {
    const seq = SEQUENCES[mode]
    const index = seq.indexOf(from)
    if (index === -1 || phaseRef.current !== from) return
    const next = seq[index + 1]
    if (!next) return

    phaseRef.current = next
    setPhase(next)

    if (next === 'done' && !completedRef.current) {
      completedRef.current = true
      setCompleted(true)
      schedule(() => onCompleteRef.current(), DONE_SETTLE_MS)
    }
  }, [mode, schedule])

  /** Complete the currently active phase (guarded, idempotent). */
  const completePhase = useCallback((target: Exclude<RitualPhase, 'done'>) => {
    if (busyRef.current || completedRef.current) return
    if (phaseRef.current !== target) return
    if (progressRef.current[target] >= 1 && target !== phaseRef.current) return

    writeProgress(target, 1)
    onPhaseCompleteRef.current?.(target)

    const settle = PHASE_SETTLE_MS[target] ?? 0
    if (settle > 0) {
      schedule(() => advanceFrom(target), settle)
    } else {
      advanceFrom(target)
    }
  }, [advanceFrom, schedule, writeProgress])

  /** Live drag/scratch update — only the active phase may move. */
  const updateGesture = useCallback((target: Exclude<RitualPhase, 'done'>, value: number) => {
    if (busyRef.current || completedRef.current) return
    if (phaseRef.current !== target) return

    const next = clamp01(value)
    writeProgress(target, next)

    // Scratching has no "release snap" — crossing the finish line wins.
    if (target === 'breakWax' && next >= 0.98) {
      completePhase('breakWax')
    }
  }, [completePhase, writeProgress])

  /** Gesture released: snap forward past the threshold, otherwise back to 0. */
  const releaseGesture = useCallback((target: Exclude<RitualPhase, 'done'>) => {
    if (busyRef.current || completedRef.current) return
    if (phaseRef.current !== target) return
    if (target === 'breakWax') return // scratch progress never snaps back

    if (progressRef.current[target] > SNAP_THRESHOLD) {
      completePhase(target)
    } else {
      writeProgress(target, 0)
    }
  }, [completePhase, writeProgress])

  /** A deliberate tap completes drag phases and stamps the wax. */
  const tapAdvance = useCallback(() => {
    if (busyRef.current || completedRef.current) return
    const current = phaseRef.current
    if (current === 'done') return

    if (current === 'breakWax') {
      updateGesture('breakWax', progressRef.current.breakWax + SCRATCH_TAP_STEP)
      return
    }
    completePhase(current)
  }, [completePhase, updateGesture])

  const activeProgress = phase === 'done' ? 1 : progress[phase]

  const overallProgress = useMemo(() => {
    const seq = SEQUENCES[mode]
    const gestures = seq.filter((p): p is Exclude<RitualPhase, 'done'> => p !== 'done')
    const sum = gestures.reduce((acc, p) => acc + progress[p], 0)
    return sum / gestures.length
  }, [mode, progress])

  return {
    phase,
    progress,
    activeProgress,
    overallProgress,
    completed,
    updateGesture,
    releaseGesture,
    tapAdvance,
    getProgress: () => progressRef.current,
    getPhase: () => phaseRef.current,
  }
}
