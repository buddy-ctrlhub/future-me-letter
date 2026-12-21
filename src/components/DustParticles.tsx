/* Dflr | Message Future Me | 2026. */
/* Der Staub der Jahrzehnte steigt auf — golden, alt, archival. */

'use client'

import { useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'

interface DustParticlesProps {
  /** Trigger the dust animation */
  trigger?: boolean
  /** Number of particles (default: 40) */
  count?: number
  /** Duration in ms (default: 3000) */
  duration?: number
  /** CSS class for container */
  className?: string
}

/**
 * DustParticles — Goldener Staub
 *
 * Beim Moment des Öffnens steigt eine kurze, goldene Staubwolke auf.
 * Wie ein altes Archiv, das nach Jahren wieder geöffnet wird.
 * Die Partikel steigen auf und verblassen langsam.
 */

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  opacity: number
  color: string
  life: number
  maxLife: number
}

const GOLDEN_COLORS = [
  'rgba(212, 165, 116, 0.9)',   // Warm gold
  'rgba(245, 215, 175, 0.7)',   // Light gold
  'rgba(180, 130, 80, 0.8)',    // Deep amber
  'rgba(220, 185, 130, 0.6)',   // Pale gold
  'rgba(160, 110, 60, 0.75)',   // Antique gold
]

export function DustParticles({
  trigger = false,
  count = 40,
  duration = 3000,
  className = '',
}: DustParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<Particle[]>([])
  const animationRef = useRef<number | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const hasTriggeredRef = useRef(false)
  // Logische Zeichenfläche (CSS-Pixel) — Canvas-Puffer läuft DPR-skaliert
  const sizeRef = useRef({ width: 0, height: 0 })

  const spawnParticles = useCallback((width: number, height: number, centerX: number, centerY: number) => {
    const particles: Particle[] = []

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const distance = Math.random() * 80

      particles.push({
        x: centerX + Math.cos(angle) * distance,
        y: centerY + Math.sin(angle) * distance,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -Math.random() * 1.2 - 0.3, // Aufsteigend
        size: Math.random() * 3 + 1,
        opacity: Math.random() * 0.6 + 0.3,
        color: GOLDEN_COLORS[Math.floor(Math.random() * GOLDEN_COLORS.length)],
        life: 0,
        maxLife: duration + Math.random() * 500,
      })
    }

    particlesRef.current = particles
  }, [count, duration])

  const animate = useCallback((timestamp: number) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (startTimeRef.current === null) {
      startTimeRef.current = timestamp
    }

    const elapsed = timestamp - startTimeRef.current
    const progress = Math.min(elapsed / duration, 1)

    // Fade old particles instead of painting over the page: the canvas must
    // stay transparent, or the trails become an opaque veil above the letter.
    const { width, height } = sizeRef.current
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
    ctx.fillRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'source-over'

    const particles = particlesRef.current

    // Update and draw particles
    particles.forEach((particle) => {
      particle.life += 16 // ~60fps
      particle.x += particle.vx
      particle.y += particle.vy

      // Slight horizontal drift (sinusoidal)
      particle.vx += Math.sin(particle.life / 500) * 0.02

      // Fade out over time
      const lifeRatio = particle.life / particle.maxLife
      const currentOpacity = particle.opacity * (1 - lifeRatio)

      if (currentOpacity > 0) {
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        ctx.fillStyle = particle.color.replace(/[\d.]+\)$/, `${currentOpacity})`)
        ctx.fill()

        // Subtle glow
        ctx.shadowBlur = 6
        ctx.shadowColor = 'rgba(212, 165, 116, 0.3)'
      }
    })

    // Continue or stop
    if (progress < 1) {
      animationRef.current = requestAnimationFrame(animate)
    } else {
      // Clear canvas completely
      ctx.clearRect(0, 0, width, height)
    }
  }, [duration])

  const triggerAnimation = useCallback(() => {
    if (hasTriggeredRef.current) return
    hasTriggeredRef.current = true

    const canvas = canvasRef.current
    if (!canvas) return

    // Reduzierte Bewegung respektieren — Staub ist reine Dekoration
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Canvas scharf auf echte Anzeigegröße × Gerätepixel skalieren
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(rect.width * dpr))
    canvas.height = Math.max(1, Math.round(rect.height * dpr))
    sizeRef.current = { width: rect.width, height: rect.height }

    const centerX = rect.width / 2
    const centerY = rect.height * 0.7 // Start from bottom

    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, rect.width, rect.height)
    }

    spawnParticles(rect.width, rect.height, centerX, centerY)
    startTimeRef.current = null

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
    }
    animationRef.current = requestAnimationFrame(animate)
  }, [spawnParticles, animate])

  // Handle trigger
  useEffect(() => {
    if (trigger && !hasTriggeredRef.current) {
      triggerAnimation()
    }
  }, [trigger, triggerAnimation])

  // Cleanup
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [])

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: trigger ? 1 : 0 }}
      transition={{ duration: 0.5, delay: trigger ? 0 : 0 }}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      />
    </motion.div>
  )
}

export default DustParticles
