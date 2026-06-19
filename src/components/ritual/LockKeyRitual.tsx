'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Lock, Key } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import {
  playLockClickSound,
  triggerHaptic,
} from '@/lib/sounds'

type RitualMode = 'seal' | 'unlock'
type LockPhase = 'insert' | 'turn' | 'lock' | 'break' | 'open' | 'done'

interface LockKeyRitualProps {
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

export function LockKeyRitual({
  mode,
  onComplete,
  busy = false,
  className = '',
  deliveryDate,
}: LockKeyRitualProps) {
  const { locale, t } = useI18n()
  const [phase, setPhase] = useState<LockPhase>(mode === 'seal' ? 'insert' : 'break')
  const [keyRotation, setKeyRotation] = useState(0)
  const [lockProgress, setLockProgress] = useState(mode === 'seal' ? 0 : 1)
  const [completed, setCompleted] = useState(false)
  const startYRef = useRef(0)
  const startXRef = useRef(0)
  const movedRef = useRef(0)
  const activePointerRef = useRef<number | null>(null)

  const sealDate = useMemo(() => formatSealDate(deliveryDate, locale), [deliveryDate, locale])

  const isLocked = lockProgress >= 1
  const keyReady = phase === 'turn' && !isLocked

  const complete = useCallback(() => {
    if (completed) return
    setCompleted(true)
    setPhase('done')
    triggerHaptic('heavy')
    setTimeout(onComplete, 650)
  }, [completed, onComplete])

  const lockIt = useCallback(() => {
    if (mode !== 'seal' || phase !== 'turn' || busy || completed) return
    playLockClickSound()
    triggerHaptic('heavy')
    setLockProgress(1)
    setTimeout(() => setPhase('lock'), 400)
    setTimeout(complete, 1200)
  }, [busy, complete, completed, mode, phase])

  const unockIt = useCallback(() => {
    if (mode !== 'unlock' || phase !== 'break' || busy || completed) return
    playLockClickSound()
    triggerHaptic('heavy')
    setLockProgress(0)
    setTimeout(() => setPhase('open'), 300)
    setTimeout(complete, 900)
  }, [busy, complete, completed, mode, phase])

  useEffect(() => {
    setPhase(mode === 'seal' ? 'insert' : 'break')
    setKeyRotation(0)
    setLockProgress(mode === 'seal' ? 0 : 1)
    setCompleted(false)
  }, [mode])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (busy || completed) return
    activePointerRef.current = event.pointerId
    startXRef.current = event.clientX
    startYRef.current = event.clientY
    movedRef.current = 0
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId || busy || completed) return

    const deltaX = event.clientX - startXRef.current
    const deltaY = event.clientY - startYRef.current
    movedRef.current = Math.max(movedRef.current, Math.abs(deltaX) + Math.abs(deltaY))

    if (mode === 'seal' && phase === 'turn') {
      const rotation = deltaX * 0.5
      setKeyRotation(rotation)
      setLockProgress(clamp(Math.abs(rotation) / 180))
    }

    if (mode === 'unlock' && phase === 'break') {
      const progress = clamp(Math.abs(deltaX) / 150)
      setKeyRotation(progress * 180)
      if (progress > 0.7) {
        unockIt()
      }
    }
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return
    activePointerRef.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)

    if (movedRef.current < 15 && phase === 'turn' && mode === 'seal') {
      lockIt()
    }
  }

  const headline = mode === 'unlock'
    ? phase === 'break'
      ? t('ritualBreakWaxHeadline')
      : phase === 'open'
        ? t('ritualUnlockHeadline')
        : t('ritualOpenDoneHeadline')
    : phase === 'insert'
      ? t('ritualInsertHeadline')
      : phase === 'turn'
        ? t('ritualStampHeadline')
        : t('ritualDoneHeadline')

  const instruction = mode === 'unlock'
    ? phase === 'break'
      ? 'Turn the key to break the lock'
      : phase === 'open'
        ? 'Your letter awaits'
        : 'Complete!'
    : phase === 'insert'
      ? 'Place your letter'
      : phase === 'turn'
        ? 'Turn the key to lock'
        : 'Locked and secured!'

  return (
    <section
      data-testid="lock-key-ritual"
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
            <p className="mb-1 text-[10px] uppercase tracking-[0.16em] sm:mb-2 sm:text-xs" style={{ color: 'var(--ritual-text-muted)' }}>Lock & Key Ritual</p>
            <h2 className="text-2xl font-semibold leading-[1.02] sm:text-5xl">{headline}</h2>
          </div>
          <div className="shrink-0 rounded-full px-3 py-1.5 text-center font-serif text-[11px] font-semibold leading-tight shadow-md sm:px-4 sm:py-2 sm:text-sm" style={{ borderColor: 'rgba(227, 207, 170, 0.25)', backgroundColor: 'rgba(244, 234, 215, 0.08)', color: 'rgba(244, 234, 215, 0.8)' }}>
            {sealDate}
          </div>
        </header>

        <div className="grid h-full w-full min-h-0 place-items-center">
          <div
            data-testid="lock-key-container"
            className="relative grid h-[400px] w-[min(500px,90vw)] place-items-center"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{
              cursor: phase === 'turn' || phase === 'break' ? 'grab' : 'default',
            }}
          >
            {/* LOCK - Center */}
            <motion.div
              className="absolute"
              animate={{
                scale: isLocked ? 1 : 0.9,
              }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className="relative w-24 h-32 rounded-lg"
                animate={{
                  y: isLocked ? -10 : 0,
                  rotateZ: lockProgress * 5,
                }}
                transition={{ duration: 0.2 }}
                style={{
                  background: `linear-gradient(135deg, #d4a45f 0%, #a0742d 100%)`,
                  boxShadow: `0 12px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.2), 0 0 ${isLocked ? 20 : 10}px rgba(212,164,95,${isLocked ? 0.4 : 0.1})`,
                }}
              >
                {/* Lock Body */}
                <div className="w-full h-16 flex items-center justify-center">
                  <Lock className="w-10 h-10 text-[#5a3a1a]" />
                </div>
                {/* Lock Keyhole */}
                <div className="absolute inset-x-0 bottom-4 h-8 flex items-center justify-center">
                  <div className="w-4 h-4 rounded-full border-2 border-[#3a2a0a] bg-[#1a0a00]" />
                </div>
              </motion.div>
            </motion.div>

            {/* KEY - Rotating */}
            <motion.div
              className="absolute left-0"
              animate={{
                x: mode === 'seal' ? -120 : 120,
                rotateZ: keyRotation,
              }}
              transition={{
                x: { duration: 0.4 },
                rotateZ: { duration: 0.1 },
              }}
              style={{
                cursor: 'grab',
              }}
            >
              <motion.div
                className="relative w-16 h-20"
                animate={{
                  scale: keyReady || phase === 'break' ? 1.1 : 1,
                }}
                transition={{ duration: 0.2 }}
              >
                {/* Key Shaft */}
                <div
                  className="w-3 h-12 mx-auto mt-2 rounded-full"
                  style={{
                    background: `linear-gradient(90deg, #c9a961 0%, #d4b970 50%, #a0742d 100%)`,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.3), inset -1px 0 2px rgba(0,0,0,0.2)',
                  }}
                />
                {/* Key Head */}
                <div
                  className="w-12 h-12 mx-auto rounded-lg flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, #d4a45f 0%, #a0742d 100%)`,
                    boxShadow: '0 6px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.2)',
                  }}
                >
                  <Key className="w-6 h-6 text-[#5a3a1a]" />
                </div>
              </motion.div>
            </motion.div>

            {/* PARTICLES on unlock */}
            <AnimatePresence>
              {lockProgress === 0 && phase === 'open' && (
                <>
                  {[...Array(8)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute w-1 h-1 rounded-full bg-[#d4a45f]"
                      initial={{ x: 0, y: 0, opacity: 1 }}
                      animate={{
                        x: Math.cos((i / 8) * Math.PI * 2) * 60,
                        y: Math.sin((i / 8) * Math.PI * 2) * 60,
                        opacity: 0,
                      }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                    />
                  ))}
                </>
              )}
            </AnimatePresence>
          </div>
        </div>

        <footer className="relative z-20 grid w-full max-w-3xl justify-items-center gap-4 text-center">
          <div className="h-1.5 w-[min(520px,88vw)] overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}>
            <motion.div
              className="h-full rounded-full"
              animate={{ width: `${lockProgress * 100}%` }}
              transition={{ duration: 0.3 }}
              style={{
                backgroundImage: 'linear-gradient(to right, var(--ritual-progress-light), var(--ritual-progress-dark))',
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
