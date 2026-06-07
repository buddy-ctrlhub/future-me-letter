'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion'
import { Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import {
  playLockClickSound,
  playPaperReleaseSound,
  triggerHaptic,
} from '@/lib/sounds'

type RitualMode = 'seal' | 'unlock'

interface TimeKeyRitualProps {
  mode: RitualMode
  onComplete: () => void
  busy?: boolean
  className?: string
}

export function TimeKeyRitual({
  mode,
  onComplete,
  busy = false,
  className = '',
}: TimeKeyRitualProps) {
  const { t } = useI18n()
  const [phase, setPhase] = useState<'idle' | 'done'>('idle')
  const [completed, setCompleted] = useState(false)
  const [flapOpen, setFlapOpen] = useState(mode === 'seal')
  const [letterPulled, setLetterPulled] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const dragY = useMotionValue(0)
  const springY = useSpring(dragY, { stiffness: 300, damping: 30 })

  const maxDrag = 100
  const snapThreshold = 60

  const pullLetter = () => {
    setLetterPulled(true)
    playPaperReleaseSound()
    triggerHaptic('medium')
    setTimeout(() => {
      setPhase('done')
      complete()
    }, 400)
  }

  const onDrag = (_: any, info: { offset: { y: number } }) => {
    const y = info.offset.y
    if (mode === 'seal') {
      if (y < -snapThreshold) setFlapOpen(true)
      else if (y > snapThreshold) setFlapOpen(false)
    } else {
      if (!letterPulled) {
        if (y < -snapThreshold) setFlapOpen(true)
      }
    }
  }

  const onDragEnd = (_: any, info: { offset: { y: number } }) => {
    const y = info.offset.y
    if (mode === 'seal') {
      if (y < -snapThreshold) {
        setFlapOpen(true)
        dragY.set(0)
      } else if (y > snapThreshold) {
        setFlapOpen(false)
        playLockClickSound()
        triggerHaptic('medium')
        setTimeout(() => {
          setPhase('done')
          complete()
        }, 400)
        dragY.set(0)
      } else {
        dragY.set(0)
      }
    } else {
      if (!letterPulled) {
        if (y < -snapThreshold) {
          setFlapOpen(true)
          pullLetter()
        } else {
          setFlapOpen(false)
          dragY.set(0)
        }
      } else {
        if (y > snapThreshold) {
          pullLetter()
        } else {
          dragY.set(0)
        }
      }
    }
  }

  const handleTap = () => {
    if (completed || busy) return
    if (mode === 'seal') {
      // Close flap on tap
      setFlapOpen(false)
      playLockClickSound()
      triggerHaptic('medium')
      setTimeout(() => {
        setPhase('done')
        complete()
      }, 500)
    } else {
      if (!letterPulled) {
        setFlapOpen(true)
        pullLetter()
      }
    }
  }

  const complete = useCallback(() => {
    if (completed || busy) return
    setCompleted(true)
    triggerHaptic('heavy')
    setTimeout(() => onComplete(), 400)
  }, [busy, completed, onComplete])

  return (
    <section
      ref={containerRef}
      data-testid="time-key-ritual"
      className={`relative flex h-full w-full touch-none select-none flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0a0806] via-[#100d0b] to-[#080706] ${className}`}
    >
      {/* Drag-area envelope */}
      <motion.div
        drag="y"
        dragConstraints={{ top: -maxDrag, bottom: maxDrag }}
        dragElastic={0.2}
        onDrag={onDrag}
        onDragEnd={onDragEnd}
        onClick={handleTap}
        style={{ y: springY, touchAction: 'none' }}
        className="z-10 flex cursor-grab flex-col items-center active:cursor-grabbing"
      >
        {/* Flap (triangle on top) */}
        <motion.div
          className="origin-bottom"
          animate={{
            rotateX: flapOpen ? 0 : -180,
            opacity: flapOpen ? 1 : 0,
          }}
          transition={{ type: 'spring', stiffness: 200, damping: 22 }}
          style={{ transformStyle: 'preserve-3d', perspective: '600px' }}
        >
          <svg width="200" height="80" viewBox="0 0 200 80" aria-hidden="true">
            <polygon
              points="10,10 100,80 190,10"
              fill="url(#ep)"
              stroke="#d4bfa5"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <polygon
              points="10,10 100,80 190,10"
              fill="url(#es)"
              opacity="0.3"
            />
          </svg>
        </motion.div>

        {/* Body (rectangle) */}
        <div className="relative">
          <svg width="200" height="140" viewBox="0 0 200 140" aria-hidden="true">
            <defs>
              <linearGradient id="ep" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f5ede0" />
                <stop offset="100%" stopColor="#e8dcc8" />
              </linearGradient>
              <linearGradient id="es" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,240,210,0.2)" />
                <stop offset="100%" stopColor="rgba(255,240,210,0)" />
              </linearGradient>
              <linearGradient id="wb" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#c43a44" />
                <stop offset="50%" stopColor="#a22a34" />
                <stop offset="100%" stopColor="#7a1a22" />
              </linearGradient>
              <linearGradient id="wg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e8bd5a" />
                <stop offset="100%" stopColor="#a07028" />
              </linearGradient>
            </defs>

            {/* Letter paper (slides out on unlock) */}
            <motion.g
              animate={{ y: letterPulled ? -200 : 0, opacity: letterPulled ? 0 : 1 }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            >
              <rect x="16" y="12" width="168" height="118" rx="3" fill="#fffcf5" stroke="#ede0cc" strokeWidth="0.5" />
              {/* Paper lines */}
              <line x1="28" y1="36" x2="172" y2="36" stroke="#ede0cc" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="28" y1="54" x2="152" y2="54" stroke="#ede0cc" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="28" y1="72" x2="132" y2="72" stroke="#ede0cc" strokeWidth="1.5" strokeLinecap="round" />
              {/* Tiny text preview */}
              <text x="28" y="28" fill="#c4ae90" fontFamily="Georgia, serif" fontSize="8" fontStyle="italic">
                {mode === 'seal' ? '...' : 'Falls du das liest...'}
              </text>
            </motion.g>

            {/* Envelope front */}
            <rect
              x="4" y="4" width="192" height="132" rx="6"
              fill="url(#ep)" stroke="#d4bfa5" strokeWidth="1.5"
            />
            <rect
              x="4" y="4" width="192" height="132" rx="6"
              fill="url(#es)"
            />

            {/* Envelope lines */}
            <path d="M 4 10 L 100 72 L 196 10" fill="none" stroke="#d4bfa5" strokeWidth="1" opacity="0.5" />
            <line x1="100" y1="72" x2="100" y2="136" stroke="#d4bfa5" strokeWidth="1" opacity="0.3" />

            {/* Wax seal (visible when closed) */}
            {!flapOpen && (
              <motion.g
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 16 }}
              >
                <circle cx="100" cy="70" r="16" fill="url(#wb)" stroke="#5a141c" strokeWidth="1" />
                <circle cx="100" cy="70" r="11" fill="none" stroke="url(#wg)" strokeWidth="1.5" opacity="0.7" />
                <text x="100" y="75" textAnchor="middle" fill="url(#wg)" fontFamily="Georgia, serif" fontSize="13" fontWeight="bold" opacity="0.85">M</text>
              </motion.g>
            )}
          </svg>
        </div>
      </motion.div>

      {/* Instruction */}
      <motion.p
        className="mt-10 text-center text-xs font-semibold uppercase tracking-[0.2em] text-[#e7bd7d]/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === 'done' ? 0 : 0.8 }}
      >
        {phase === 'done' ? '' :
          mode === 'seal'
            ? '↓ Nach unten ziehen'
            : letterPulled ? '' : '↑ Nach oben ziehen'}
      </motion.p>

      {/* Drag hint */}
      {phase !== 'done' && (
        <motion.p
          className="mt-2 text-center text-xs text-brand-bone/30"
          animate={{ y: [0, -3, 0] }}
          transition={{ repeat: Infinity, duration: 1.6 }}
        >
          {mode === 'seal' ? 'Brief schließen' : 'Brief öffnen'}
        </motion.p>
      )}

      {/* Done check */}
      <AnimatePresence>
        {phase === 'done' && (
          <motion.div
            className="fixed inset-0 z-20 flex items-center justify-center bg-[#0a0806]/80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-emerald-300/40 bg-emerald-400/10"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 160, damping: 14 }}
            >
              <Check className="h-12 w-12 text-emerald-300" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
