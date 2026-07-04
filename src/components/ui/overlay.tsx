'use client'

/**
 * Overlay foundation — one consistent behavior for every layered surface
 * (modals, palettes, drawers, dropdowns, popovers).
 *
 * Guarantees:
 * - Escape closes only the top-most open overlay (global stack).
 * - Click/press outside the panel closes it (configurable).
 * - Body scroll is locked while a blocking overlay is open (ref-counted,
 *   with scrollbar-width compensation so the page never jumps).
 * - Focus moves into the panel on open and is restored on close.
 * - Exit animations always run (AnimatePresence lives inside <Modal>).
 */

import { ReactNode, RefObject, useEffect, useId, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// ─── Escape stack ────────────────────────────────────────────────────────
// Only the overlay opened last should react to Escape.

const escapeStack: string[] = []

function pushEscape(id: string) {
  escapeStack.push(id)
}

function popEscape(id: string) {
  const index = escapeStack.lastIndexOf(id)
  if (index !== -1) escapeStack.splice(index, 1)
}

function isTopOfEscapeStack(id: string) {
  return escapeStack[escapeStack.length - 1] === id
}

// ─── Scroll lock (ref-counted) ───────────────────────────────────────────

let scrollLockCount = 0
let previousOverflow = ''
let previousPaddingRight = ''

function acquireScrollLock() {
  scrollLockCount += 1
  if (scrollLockCount > 1) return

  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
  previousOverflow = document.body.style.overflow
  previousPaddingRight = document.body.style.paddingRight
  document.body.style.overflow = 'hidden'
  if (scrollbarWidth > 0) {
    document.body.style.paddingRight = `${scrollbarWidth}px`
  }
}

function releaseScrollLock() {
  scrollLockCount = Math.max(0, scrollLockCount - 1)
  if (scrollLockCount > 0) return

  document.body.style.overflow = previousOverflow
  document.body.style.paddingRight = previousPaddingRight
}

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    acquireScrollLock()
    return releaseScrollLock
  }, [active])
}

// ─── Dismiss behavior (Escape + click-outside) ───────────────────────────

interface DismissOptions {
  open: boolean
  onClose: () => void
  /** Element that counts as "inside"; presses outside it dismiss. */
  insideRef: RefObject<HTMLElement>
  closeOnEscape?: boolean
  closeOnOutsidePress?: boolean
}

export function useDismiss({
  open,
  onClose,
  insideRef,
  closeOnEscape = true,
  closeOnOutsidePress = true,
}: DismissOptions) {
  const id = useId()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return

    pushEscape(id)

    const onKeyDown = (event: KeyboardEvent) => {
      if (!closeOnEscape || event.key !== 'Escape') return
      if (!isTopOfEscapeStack(id)) return
      event.stopPropagation()
      onCloseRef.current()
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!closeOnOutsidePress) return
      if (!isTopOfEscapeStack(id)) return
      const inside = insideRef.current
      if (!inside || !(event.target instanceof Node) || inside.contains(event.target)) return
      // Trigger buttons opt out so their own onClick can toggle the overlay
      // without the outside-press closing it first (which would re-open it).
      if (event.target instanceof Element && event.target.closest('[data-dismiss-ignore]')) return
      onCloseRef.current()
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      popEscape(id)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [open, id, closeOnEscape, closeOnOutsidePress, insideRef])
}

// ─── Focus management ────────────────────────────────────────────────────

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useFocusContainment(open: boolean, panelRef: RefObject<HTMLElement>) {
  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const panel = panelRef.current

    if (panel) {
      const autofocus = panel.querySelector<HTMLElement>('[data-autofocus]')
        ?? panel.querySelector<HTMLElement>(FOCUSABLE)
      ;(autofocus ?? panel).focus({ preventScroll: true })
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusables = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement

      if (event.shiftKey && (active === first || active === panelRef.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [open, panelRef])
}

// ─── Modal ───────────────────────────────────────────────────────────────

interface ModalProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  /** Extra classes for the centered panel wrapper. */
  panelClassName?: string
  /** Vertical alignment of the panel. */
  align?: 'center' | 'top'
  closeOnEscape?: boolean
  closeOnBackdrop?: boolean
  ariaLabel?: string
  zIndexClassName?: string
  testId?: string
}

export function Modal({
  open,
  onClose,
  children,
  panelClassName = '',
  align = 'center',
  closeOnEscape = true,
  closeOnBackdrop = true,
  ariaLabel,
  zIndexClassName = 'z-50',
  testId,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useScrollLock(open)
  useDismiss({
    open,
    onClose,
    insideRef: panelRef,
    closeOnEscape,
    closeOnOutsidePress: closeOnBackdrop,
  })
  useFocusContainment(open, panelRef)

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className={`fixed inset-0 ${zIndexClassName} flex justify-center bg-black/40 p-4 backdrop-blur-sm ${align === 'center' ? 'items-center' : 'items-start sm:pt-16'}`}
          data-testid={testId}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            tabIndex={-1}
            initial={{ scale: 0.96, y: 8, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: 8, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`outline-none ${panelClassName}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
