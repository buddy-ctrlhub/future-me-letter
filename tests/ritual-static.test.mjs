import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

const ritualPath = 'src/components/ritual/TimeKeyRitual.tsx'
const machinePath = 'src/components/ritual/useRitualMachine.ts'
assert.equal(existsSync(join(root, ritualPath)), true, 'TimeKeyRitual component must exist')
assert.equal(existsSync(join(root, machinePath)), true, 'ritual state machine must be its own module')

const ritual = read(ritualPath)
assert.match(ritual, /data-testid="time-key-ritual"/, 'ritual root needs a stable test id')
assert.match(ritual, /data-testid="wax-stage"/, 'sealing needs a wax-first stage')
assert.match(ritual, /data-testid="key-stage"/, 'ritual needs a key lock/unlock stage')
assert.match(ritual, /onPointerDown/, 'ritual must be active, not passive animation only')

// ── State machine: every path clean, no double fire, re-enterable ────────
const machine = read(machinePath)
assert.match(machine, /completingRef/, 'a phase must complete exactly once (no double sound/advance)')
assert.match(machine, /const reset = useCallback/, 'machine must expose reset() so the ritual is re-enterable')
assert.match(machine, /const skip = useCallback/, 'machine must expose skip() for the leave path')
assert.match(machine, /completedRef\.current = false/, 'reset() must re-arm the machine after completion')
assert.match(machine, /timeoutsRef\.current\.forEach\(window\.clearTimeout\)/, 'reset/done must cancel pending timers')
assert.match(machine, /updateGesture[\s\S]{0,400}completingRef\.current/, 'gesture input must be frozen while a phase completes')

// ── Ritual view: skippable, accessible, honest motion ───────────────────
assert.match(ritual, /skippable\?: boolean/, 'ritual must accept a skippable opt-in')
assert.match(ritual, /data-testid="ritual-skip"/, 'skip must be a real, visible control')
assert.match(ritual, /event\.key === 'Escape'/, 'Escape must leave the ritual')
assert.match(ritual, /role="dialog"/, 'the full-screen ritual must be a dialog')
assert.match(ritual, /aria-modal="true"/, 'the ritual dialog must be modal')
assert.match(ritual, /aria-live="polite"/, 'phase changes must be announced to screen readers')
assert.match(ritual, /useReducedMotion/, 'reduced motion must come from the media query, not a guess')
assert.match(ritual, /REDUCED_DURATION = 0\.15/, 'reduced motion trims motion to a 150 ms fade')
assert.match(ritual, /const \{ locale, t, dir \} = useI18n\(\)/, 'ritual must read text direction')
assert.match(ritual, /dir === 'rtl'/, 'ritual must mirror what is directional for Arabic')
assert.doesNotMatch(ritual, /className="[^"]*\btext-left\b/, 'use logical alignment so Arabic mirrors')
assert.match(ritual, /previouslyFocused|document\.activeElement/, 'focus must return to where it came from')
assert.match(ritual, /hasPointerCapture/, 'pointer capture must be released defensively')

// ── Reader page: honest error states, already-opened, replay ────────────
const reader = read('src/app/capsule/[id]/page.tsx')
assert.match(reader, /TimeKeyRitual/, 'reader must use the time key ritual before revealing')
assert.match(reader, /mode="unlock"/, 'reader must use unlock mode')
assert.doesNotMatch(reader, /SealFragment/, 'reader should not use tap-to-break seal anymore')
assert.match(reader, /min-h-screen relative overflow-hidden mfm-page/, 'reader page must clip decorative glow overflow on mobile')
assert.match(reader, /openNetworkError/, 'a network failure must be named honestly, not as "missing"')
assert.match(reader, /openRetry/, 'the error state must offer a way out')
assert.match(reader, /mfm-opened/, 'an opened capsule must be remembered')
assert.match(reader, /openAlreadyOpened/, 'the already-opened state must be shown')
assert.match(reader, /openReplayRitual/, 'an opened capsule must be re-enterable')
assert.match(reader, /clearTimeout/, 'the reveal delay must be cleaned up')
assert.match(reader, /isDevPreviewMode/, 'dev preview must reach the ritual for browser verification')

// ── i18n: every new string exists in de, en and ar ──────────────────────
const i18n = read('src/lib/i18n.tsx')
for (const key of ['ritualSkip', 'openNetworkError', 'openRetry', 'openAlreadyOpened', 'openReplayRitual']) {
  const count = (i18n.match(new RegExp(`\\b${key}:`, 'g')) || []).length
  assert.equal(count, 3, `${key} must exist in de, en and ar`)
}

const dashboard = read('src/app/dashboard/page.tsx')
assert.doesNotMatch(dashboard, /Vault Lab|vNext|Roadmap|Chronik 1270/, 'dashboard must not show lab/roadmap branding clutter')

const home = read('src/app/page.tsx')
assert.doesNotMatch(home, /Brand Film|Film Session|21st Inspired|Roadmap|vNext|Brand World|Phone App Soon/, 'home must not show internal showcase copy')

console.log('ritual static checks passed')
