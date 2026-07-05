/* Dflr | Message Future Me | 2026. */

'use client'

import { MotionConfig } from 'framer-motion'

/**
 * Respektiert systemweit "Bewegung reduzieren":
 * Framer-Motion deaktiviert dann Transform-/Layout-Animationen automatisch.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
