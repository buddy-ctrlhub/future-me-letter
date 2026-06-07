/* Dflr | Message Future Me | 2026. */
/* Der Brief atmet — Parallax gibt ihm Tiefe. */

'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

interface ParallaxConfig {
  sensitivity?: number // How much movement (default: 0.05)
  maxOffset?: number  // Max pixels to move (default: 15)
  smoothing?: number   // Lerp factor (default: 0.08)
}

/**
 * useMouseParallax
 *
 * Simple parallax effect based on mouse position.
 * Element follows cursor with smooth interpolation.
 */
export function useMouseParallax(config: ParallaxConfig = {}) {
  const { sensitivity = 0.05, maxOffset = 15, smoothing = 0.08 } = config

  const elementRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef({ x: 0, y: 0 })
  const currentRef = useRef({ x: 0, y: 0 })
  const rafRef = useRef<number | null>(null)

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!elementRef.current) return

    const rect = elementRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2

    const deltaX = (e.clientX - centerX) * sensitivity
    const deltaY = (e.clientY - centerY) * sensitivity

    targetRef.current = {
      x: Math.max(-maxOffset, Math.min(maxOffset, deltaX)),
      y: Math.max(-maxOffset, Math.min(maxOffset, deltaY)),
    }
  }, [sensitivity, maxOffset])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    element.addEventListener('mousemove', handleMouseMove)

    const animate = () => {
      // Lerp current position toward target
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * smoothing
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * smoothing

      element.style.transform = `translate(${currentRef.current.x}px, ${currentRef.current.y}px)`

      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)

    return () => {
      element.removeEventListener('mousemove', handleMouseMove)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [handleMouseMove, smoothing])

  return elementRef
}

/**
 * useGyroParallax
 *
 * Parallax effect based on device orientation (gyroscope).
 * Falls back to mouse on desktop.
 */
export function useGyroParallax(config: ParallaxConfig = {}) {
  const { sensitivity = 0.1, maxOffset = 20, smoothing = 0.06 } = config

  const elementRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef({ x: 0, y: 0 })
  const currentRef = useRef({ x: 0, y: 0 })
  const rafRef = useRef<number | null>(null)
  const [hasGyro, setHasGyro] = useState(false)

  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    if (event.beta === null || event.gamma === null) return

    setHasGyro(true)

    const beta = event.beta  // -180 to 180 (front/back tilt)
    const gamma = event.gamma // -90 to 90 (left/right tilt)

    const deltaX = (gamma / 90) * maxOffset * sensitivity * 2
    const deltaY = ((beta - 45) / 90) * maxOffset * sensitivity * 2 // 45° neutral

    targetRef.current = {
      x: Math.max(-maxOffset, Math.min(maxOffset, deltaX)),
      y: Math.max(-maxOffset, Math.min(maxOffset, deltaY)),
    }
  }, [sensitivity, maxOffset])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    // Try device orientation first
    if (typeof DeviceOrientationEvent !== 'undefined') {
      // iOS 13+ requires permission
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        // Will need user gesture to request
        document.addEventListener('click', async () => {
          try {
            const permission = await (DeviceOrientationEvent as any).requestPermission()
            if (permission === 'granted') {
              window.addEventListener('deviceorientation', handleOrientation)
            }
          } catch (e) {
            // Fallback to mouse
          }
        }, { once: true })
      } else {
        window.addEventListener('deviceorientation', handleOrientation)
      }
    }

    // Fallback to mouse on desktop
    const handleMouseMove = (e: MouseEvent) => {
      if (hasGyro) return

      const rect = element.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2

      const deltaX = ((e.clientX - centerX) / window.innerWidth) * 2 * maxOffset
      const deltaY = ((e.clientY - centerY) / window.innerHeight) * 2 * maxOffset

      targetRef.current = {
        x: Math.max(-maxOffset, Math.min(maxOffset, deltaX)),
        y: Math.max(-maxOffset, Math.min(maxOffset, deltaY)),
      }
    }

    element.addEventListener('mousemove', handleMouseMove)

    const animate = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * smoothing
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * smoothing

      element.style.transform = `translate(${currentRef.current.x}px, ${currentRef.current.y}px)`

      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation)
      element.removeEventListener('mousemove', handleMouseMove)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [handleOrientation, hasGyro, smoothing])

  return elementRef
}

/**
 * useHybridParallax
 *
 * Best of both worlds: Mouse on desktop, Gyro on mobile.
 * Seamlessly switches between input methods.
 */
export function useHybridParallax(config: ParallaxConfig = {}) {
  const { sensitivity = 0.05, maxOffset = 15, smoothing = 0.08 } = config

  const elementRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef({ x: 0, y: 0 })
  const currentRef = useRef({ x: 0, y: 0 })
  const rafRef = useRef<number | null>(null)
  const isMobileRef = useRef(false)

  const updateTarget = useCallback((x: number, y: number) => {
    targetRef.current = {
      x: Math.max(-maxOffset, Math.min(maxOffset, x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, y)),
    }
  }, [maxOffset])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    // Detect mobile
    isMobileRef.current = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

    // Handle device orientation (mobile)
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return

      const gamma = event.gamma
      const beta = event.beta

      updateTarget(
        (gamma / 90) * maxOffset,
        ((beta - 45) / 90) * maxOffset
      )
    }

    // Handle mouse movement (desktop)
    const handleMouseMove = (e: MouseEvent) => {
      if (isMobileRef.current) return

      const rect = element.getBoundingClientRect()
      updateTarget(
        ((e.clientX - rect.left - rect.width / 2) / rect.width) * 2 * maxOffset * sensitivity * 10,
        ((e.clientY - rect.top - rect.height / 2) / rect.height) * 2 * maxOffset * sensitivity * 10
      )
    }

    // Handle touch movement (mobile fallback)
    const handleTouchMove = (e: TouchEvent) => {
      if (!isMobileRef.current || e.touches.length === 0) return

      const touch = e.touches[0]
      const rect = element.getBoundingClientRect()
      updateTarget(
        ((touch.clientX - rect.left - rect.width / 2) / rect.width) * 2 * maxOffset,
        ((touch.clientY - rect.top - rect.height / 2) / rect.height) * 2 * maxOffset
      )
    }

    // Register listeners
    window.addEventListener('deviceorientation', handleOrientation)
    element.addEventListener('mousemove', handleMouseMove)
    element.addEventListener('touchmove', handleTouchMove)

    // Animation loop
    const animate = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * smoothing
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * smoothing

      element.style.transform = `translate(${currentRef.current.x.toFixed(2)}px, ${currentRef.current.y.toFixed(2)}px)`

      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)

    // Cleanup
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation)
      element.removeEventListener('mousemove', handleMouseMove)
      element.removeEventListener('touchmove', handleTouchMove)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [updateTarget, sensitivity, smoothing, maxOffset])

  return elementRef
}

export default { useMouseParallax, useGyroParallax, useHybridParallax }
