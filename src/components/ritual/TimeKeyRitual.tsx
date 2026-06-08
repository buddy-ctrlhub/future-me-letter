'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import {
  playLockClickSound,
  triggerHaptic,
} from '@/lib/sounds'

type RitualMode = 'seal' | 'unlock'

interface TimeKeyRitualProps {
  mode: RitualMode
  onComplete: () => void
  busy?: boolean
  className?: string
}

/* ─────────────────────────────────────────────
   TimeKeyRitual — Versiegelung & Siegelbruch
   Akt II: Das Zeit-Siegel / Akt III: Der Bruch
   ───────────────────────────────────────────── */

export function TimeKeyRitual({
  mode,
  onComplete,
  busy = false,
  className = '',
}: TimeKeyRitualProps) {
  const { t } = useI18n()
  const [phase, setPhase] = useState<'intro' | 'active' | 'done'>('intro')
  const [completed, setCompleted] = useState(false)
  const [particles, setParticles] = useState<{ id: number; x: number; y: number; size: number; delay: number }[]>([])
  const [burstParticles, setBurstParticles] = useState<{ id: number; angle: number; distance: number; size: number; color: string }[]>([])
  const [cracked, setCracked] = useState(false)
  const [lightBeam, setLightBeam] = useState(false)

  // Generate particles on mount
  useEffect(() => {
    const p = Array.from({ length: mode === 'seal' ? 30 : 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 1.5 + Math.random() * 3,
      delay: Math.random() * 2,
    }))
    setParticles(p)

    // Intro → Active after 800ms
    const t1 = setTimeout(() => setPhase('active'), 800)
    return () => clearTimeout(t1)
  }, [mode])

  /* Seal: build wax seal → glow → snap */
  const runSeal = useCallback(() => {
    if (completed || busy) return
    playLockClickSound()
    triggerHaptic('heavy')

    // Glow flash
    setLightBeam(true)
    setTimeout(() => setLightBeam(false), 600)

    setTimeout(() => {
      setPhase('done')
      triggerHaptic('heavy')
      setTimeout(() => {
        setCompleted(true)
        setTimeout(() => onComplete(), 500)
      }, 400)
    }, 800)
  }, [busy, completed, onComplete])

  /* Unseal: tap → crack → burst → reveal */
  const runUnseal = useCallback(() => {
    if (completed || busy) return

    // Crack the seal
    setCracked(true)
    playLockClickSound()
    triggerHaptic('heavy')

    // Light burst
    setLightBeam(true)

    // Generate burst particles
    const bp = Array.from({ length: 24 }, (_, i) => ({
      id: i,
      angle: (360 / 24) * i + Math.random() * 20,
      distance: 80 + Math.random() * 120,
      size: 3 + Math.random() * 5,
      color: ['#e8bd5a', '#a07028', '#fff8e7', '#722F37', '#ffd700'][Math.floor(Math.random() * 5)],
    }))
    setBurstParticles(bp)

    triggerHaptic('medium')

    setTimeout(() => {
      setPhase('done')
      setTimeout(() => {
        setCompleted(true)
        setTimeout(() => onComplete(), 500)
      }, 400)
    }, 1200)
  }, [busy, completed, onComplete])

  const handleTap = () => {
    if (phase !== 'active' || completed || busy) return
    if (mode === 'seal') runSeal()
    else runUnseal()
  }

  // Auto-complete if busy (AI processing)
  useEffect(() => {
    if (busy && phase === 'active') {
      if (mode === 'seal') runSeal()
    }
  }, [busy, phase, mode, runSeal])

  return (
    <section
      data-testid="time-key-ritual"
      className={`
        relative flex h-full w-full touch-none select-none
        flex-col items-center justify-center overflow-hidden
        bg-gradient-to-b from-[#0a0806] via-[#100d0b] to-[#080706]
        ${className}
      `}
    >
      {/* Ambient floating particles (golden dust) */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: mode === 'seal'
              ? 'radial-gradient(circle, #e8bd5a 0%, rgba(232,189,90,0) 70%)'
              : 'radial-gradient(circle, rgba(232,189,90,0.6) 0%, rgba(232,189,90,0) 70%)',
          }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{
            opacity: [0, 0.8, 0],
            scale: [0, 1.5, 0],
            y: [0, -40 - Math.random() * 60],
          }}
          transition={{
            duration: 3 + Math.random() * 2,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Burst particles (unseal only) */}
      <AnimatePresence>
        {burstParticles.map((bp) => (
          <motion.div
            key={`burst-${bp.id}`}
            className="absolute rounded-full pointer-events-none"
            style={{
              width: bp.size,
              height: bp.size,
              background: bp.color,
              boxShadow: `0 0 ${bp.size * 2}px ${bp.color}`,
            }}
            initial={{ x: '50vw', y: '50vh', opacity: 1, scale: 0 }}
            animate={{
              x: `calc(50vw + ${Math.cos((bp.angle * Math.PI) / 180) * bp.distance}px)`,
              y: `calc(50vh + ${Math.sin((bp.angle * Math.PI) / 180) * bp.distance}px)`,
              opacity: 0,
              scale: [0, 1.5, 0],
            }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        ))}
      </AnimatePresence>

      {/* Light beam */}
      <AnimatePresence>
        {lightBeam && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: mode === 'seal' ? 0.3 : 0.15 }}
            style={{
              background: mode === 'seal'
                ? 'radial-gradient(circle at center, rgba(232,189,90,0.4) 0%, rgba(232,189,90,0.1) 40%, transparent 70%)'
                : 'radial-gradient(circle at center, rgba(255,248,231,0.8) 0%, rgba(232,189,90,0.3) 30%, transparent 60%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Main ritual content */}
      <div className="relative z-10 flex flex-col items-center gap-8">
        {/* === THE SEAL / THE SEAL BREAK === */}
        <motion.button
          onClick={handleTap}
          disabled={phase !== 'active' || completed || busy}
          className="group relative flex flex-col items-center gap-6 cursor-pointer disabled:cursor-wait"
          whileTap={mode === 'seal' && phase === 'active' ? { scale: 0.95 } : {}}
        >
          {/* Wax Seal Circle */}
          <motion.div
            className="relative flex items-center justify-center"
            initial={{ scale: 0, rotate: -30 }}
            animate={{
              scale: phase === 'done' ? [1, 1.2, 0] : phase === 'intro' ? [0, 1] : 1,
              rotate: phase === 'done' ? [0, 10, -10, 0] : phase === 'intro' ? [-30, 0] : 0,
            }}
            transition={{
              duration: phase === 'done' ? 0.6 : 0.8,
              ease: 'easeOut',
            }}
          >
            {/* Outer glow ring */}
            <motion.div
              className="absolute rounded-full"
              style={{
                width: 200,
                height: 200,
                border: '2px solid rgba(232,189,90,0.2)',
              }}
              animate={{
                scale: mode === 'seal' && phase === 'active' ? [1, 1.1, 1] : 1,
                opacity: mode === 'seal' && phase === 'active' ? [0.3, 0.6, 0.3] : 0.3,
              }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Wax seal body */}
            <motion.div
              className="rounded-full flex items-center justify-center"
              style={{
                width: 140,
                height: 140,
                background: mode === 'seal'
                  ? 'radial-gradient(circle at 35% 35%, #d44a52 0%, #8b1a22 50%, #5a141c 100%)'
                  : 'radial-gradient(circle at 35% 35%, #8b3a44 0%, #5a141c 50%, #3a0a10 100%)',
                boxShadow: cracked
                  ? '0 0 40px rgba(232,189,90,0.3), inset 0 0 30px rgba(0,0,0,0.3)'
                  : '0 0 20px rgba(232,189,90,0.15), inset 0 0 20px rgba(0,0,0,0.2)',
              }}
              animate={
                mode === 'seal' && phase === 'active'
                  ? { boxShadow: [
                      '0 0 20px rgba(232,189,90,0.15), inset 0 0 20px rgba(0,0,0,0.2)',
                      '0 0 40px rgba(232,189,90,0.4), inset 0 0 20px rgba(0,0,0,0.2)',
                      '0 0 20px rgba(232,189,90,0.15), inset 0 0 20px rgba(0,0,0,0.2)',
                    ]}
                  : mode === 'unlock' && cracked
                  ? { boxShadow: [
                      '0 0 40px rgba(232,189,90,0.3), inset 0 0 30px rgba(0,0,0,0.3)',
                      '0 0 60px rgba(255,248,231,0.5), inset 0 0 30px rgba(0,0,0,0.3)',
                    ]}
                  : {}
              }
              transition={{ duration: 1.5, repeat: mode === 'seal' && phase === 'active' ? Infinity : 0, ease: 'easeInOut' }}
            >
              {/* Golden inner circle */}
              <div
                className="rounded-full flex items-center justify-center"
                style={{
                  width: 90,
                  height: 90,
                  background: 'radial-gradient(circle at 40% 40%, #e8bd5a 0%, #a07028 60%, #7a5a1a 100%)',
                }}
              >
                {/* Embossed letter */}
                <span
                  className="text-4xl font-bold tracking-wider"
                  style={{
                    color: '#5a141c',
                    textShadow: '0 1px 2px rgba(232,189,90,0.3)',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                  }}
                >
                  {mode === 'seal' ? '∞' : '✦'}
                </span>
              </div>

              {/* Crack overlay (unseal) */}
              {cracked && (
                <motion.svg
                  className="absolute inset-0 w-full h-full"
                  viewBox="0 0 140 140"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                >
                  <motion.path
                    d="M 70 10 L 55 40 L 65 60 L 45 85 L 60 100 L 50 130"
                    fill="none"
                    stroke="rgba(255,248,231,0.8)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                  <motion.path
                    d="M 70 10 L 85 35 L 75 55 L 95 75 L 80 95 L 90 120"
                    fill="none"
                    stroke="rgba(255,248,231,0.6)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.3, delay: 0.15 }}
                  />
                  <motion.path
                    d="M 65 60 L 35 65 L 25 50"
                    fill="none"
                    stroke="rgba(255,248,231,0.5)"
                    strokeWidth="1"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.2, delay: 0.3 }}
                  />
                </motion.svg>
              )}
            </motion.div>
          </motion.div>

          {/* Label */}
          <motion.p
            className="text-center text-sm font-semibold uppercase tracking-[0.22em]"
            style={{ color: 'rgba(232,189,90,0.6)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === 'done' ? 0 : 0.8 }}
          >
            {phase === 'intro'
              ? mode === 'seal' ? 'Siegel bereit' : 'Siegel intakt'
              : phase === 'done'
              ? ''
              : mode === 'seal'
              ? '🔴 Zum Versiegeln tippen'
              : '💎 Zum Brechen tippen'}
          </motion.p>
        </motion.button>

        {/* Subtext */}
        {phase === 'active' && (
          <motion.p
            className="text-center text-xs"
            style={{ color: 'rgba(232,189,90,0.3)' }}
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {mode === 'seal'
              ? 'Einmal versiegelt, für immer bewahrt'
              : 'Der Bruch des Siegels befreit die Vergangenheit'}
          </motion.p>
        )}
      </div>

      {/* Completion overlay */}
      <AnimatePresence>
        {phase === 'done' && (
          <motion.div
            className="fixed inset-0 z-20 flex items-center justify-center"
            style={{ background: 'rgba(10, 8, 6, 0.8)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="flex h-28 w-28 items-center justify-center rounded-full"
              style={{
                border: '2px solid rgba(232,189,90,0.4)',
                background: 'radial-gradient(circle, rgba(232,189,90,0.15) 0%, transparent 70%)',
              }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 160, damping: 14 }}
            >
              <Check className="h-12 w-12" style={{ color: '#e8bd5a' }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
