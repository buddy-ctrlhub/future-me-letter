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
 *   scheduled with a tracked timeout that is cancelled on unmount/reset.
 * - On gesture release, progress past SNAP_THRESHOLD completes the phase,
 *   otherwise it snaps back to 0 — the same rule for every drag phase.
 * - `done` fires onComplete exactly once, after the settle delay.
 * - reset() re-arms the machine so the ritual can be entered again.
 * - skip() leaves the ritual immediately and fires onComplete once.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type RitualMode = 'seal' | 'unlock'
export type RitualPhase = 'insert' | 'close' | 'stamp' | 'breakWax' | 'open' | 'pull' | 'done'

const SEQUENCES: Record<RitualMode, RitualPhase[]> = {
  seal: ['insert', 'close', 'stamp', 'done'],
  unlock: ['breakWax', 'open', 'pull', 'done'],
}

/** Drag progress at release that counts as "meant it" and completes the phase. */
export const SNAP_THRESHOLD = 0.6
/** Below the threshold the gesture sinks back but keeps part of its progress —
 * the paper "remembers" being handled without gifting the phase. */
export const RELEASE_RETENTION = 0.6
/** Path length (px) of scratching that fully loosens the wax seal (~3-4 strokes). */
export const SCRATCH_TRAVEL_PX = 340
/** Scratch progress added per tap — a nudge, never a shortcut. */
export const SCRATCH_TAP_STEP = 0.12
/** Drag progress added per tap on drag phases — same idea: nudge, not skip. */
export const DRAG_TAP_STEP = 0.15

/** Pause between a completed phase and the next one becoming active. */
const PHASE_SETTLE_MS: Partial<Record<RitualPhase, number>> = {
  insert: 260,
  close: 300,
  stamp: 1100,
  breakWax: 420,
  open: 200,
  pull: 260,
}
/** Pause on `done` before onComplete hands control back to the page.
 * Kept short: the letter should be readable about 1.2s after the last gesture. */
const DONE_SETTLE_MS = 400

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
  // True from the moment a phase completes until the next phase is active:
  // freezes gesture input so one phase can never fire twice.
  const completingRef = useRef(false)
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

  const cancelScheduled = useCallback(() => {
    timeoutsRef.current.forEach(window.clearTimeout)
    timeoutsRef.current = []
  }, [])

  /** Re-arm the machine from scratch: same sequence, no pending timers. */
  const reset = useCallback(() => {
    cancelScheduled()
    completingRef.current = false
    completedRef.current = false
    phaseRef.current = SEQUENCES[mode][0]
    progressRef.current = initialProgress()
    setPhase(SEQUENCES[mode][0])
    setProgress(initialProgress())
    setCompleted(false)
  }, [cancelScheduled, mode])

  // Reset fully when the mode changes; cancel everything on unmount.
  useEffect(() => {
    reset()
    return cancelScheduled
  }, [reset, cancelScheduled])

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

    completingRef.current = false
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
    if (busyRef.current || completedRef.current || completingRef.current) return
    if (phaseRef.current !== target) return

    completingRef.current = true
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
    if (busyRef.current || completedRef.current || completingRef.current) return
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
    if (busyRef.current || completedRef.current || completingRef.current) return
    if (phaseRef.current !== target) return
    if (target === 'breakWax') return // scratch progress never snaps back

    if (progressRef.current[target] > SNAP_THRESHOLD) {
      completePhase(target)
    } else {
      writeProgress(target, progressRef.current[target] * RELEASE_RETENTION)
    }
  }, [completePhase, writeProgress])

  /**
   * A deliberate tap nudges the active gesture forward — it never completes
   * a phase on its own. The letter has to be handled, not clicked through.
   * Exception: stamping IS a press, so a tap on the stamp phase counts fully.
   */
  const tapAdvance = useCallback(() => {
    if (busyRef.current || completedRef.current || completingRef.current) return
    const current = phaseRef.current
    if (current === 'done') return

    if (current === 'stamp') {
      completePhase('stamp')
      return
    }
    if (current === 'breakWax') {
      updateGesture('breakWax', progressRef.current.breakWax + SCRATCH_TAP_STEP)
      return
    }
    const next = progressRef.current[current] + DRAG_TAP_STEP
    if (next > SNAP_THRESHOLD) {
      completePhase(current)
    } else {
      updateGesture(current, next)
    }
  }, [completePhase, updateGesture])

  /**
   * Accessible path (reduced motion / keyboard): one deliberate activation
   * completes the active phase. The view gates this behind user preference.
   */
  const accessibleAdvance = useCallback(() => {
    if (busyRef.current || completedRef.current || completingRef.current) return
    const current = phaseRef.current
    if (current === 'done') return
    completePhase(current)
  }, [completePhase])

  /** Leave the ritual now: no settle, onComplete exactly once. */
  const skip = useCallback(() => {
    if (completedRef.current) return
    cancelScheduled()
    completingRef.current = false
    completedRef.current = true
    phaseRef.current = 'done'
    setPhase('done')
    setCompleted(true)
    schedule(() => onCompleteRef.current(), 0)
  }, [cancelScheduled, schedule])

  const overallProgress = useMemo(() => {
    const seq = SEQUENCES[mode]
    const gestures = seq.filter((p): p is Exclude<RitualPhase, 'done'> => p !== 'done')
    const sum = gestures.reduce((acc, p) => acc + progress[p], 0)
    return sum / gestures.length
  }, [mode, progress])

  return {
    phase,
    progress,
    overallProgress,
    completed,
    updateGesture,
    releaseGesture,
    tapAdvance,
    accessibleAdvance,
    reset,
    skip,
    getProgress: () => progressRef.current,
    getPhase: () => phaseRef.current,
  }
}
