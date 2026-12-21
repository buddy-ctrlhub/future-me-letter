// Regression checks for the final audit (5 HIGH, 9 MEDIUM, 1 LOW, Break,
// Blast radius). Each block maps to one finding and fails on the old code.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')
const count = (text, pattern) => (text.match(pattern) ?? []).length

// ── HIGH: password login must persist the session in cookies ──────────────
const client = read('src/lib/supabase/client.ts')
assert.match(client, /createBrowserClient/, 'browser client must use @supabase/ssr so middleware sees the session')
assert.match(client, /from '@supabase\/ssr'/, 'browser client must import from @supabase/ssr')
assert.doesNotMatch(client, /from '@supabase\/supabase-js'/, 'browser client must not be the localStorage-only supabase-js client')

// ── HIGH: ritual needs a keyboard/switch path per phase ────────────────────
const ritual = read('src/components/ritual/TimeKeyRitual.tsx')
assert.match(ritual, /data-testid="ritual-accessible-advance"/, 'ritual needs an accessible advance button')
assert.match(ritual, /onClick=\{\(\) => machine\.accessibleAdvance\(\)\}/, 'accessible advance must complete the active phase on activation')

// ── HIGH: dashboard icon buttons need accessible names ────────────────────
const dashboard = read('src/app/dashboard/page.tsx')
for (const key of ["dashShare", "dashDeleteBtn", "editorEdit"]) {
  assert.match(dashboard, new RegExp(`aria-label=\\{t\\('${key}'\\)\\}`), `dashboard icon button needs aria-label: ${key}`)
}

// ── HIGH: copy must match the code (no fake E2E encryption / no-cookie claim)
const i18n = read('src/lib/i18n.tsx')
assert.doesNotMatch(i18n, /Ende-zu-Ende verschlüsselt|end-to-end encrypted|مشفرة من النهاية إلى النهاية/, 'must not claim end-to-end encryption that does not exist')
assert.doesNotMatch(i18n, /Keine Cookies|No cookies|لا ملفات تعريف ارتباط/, 'must not claim the app sets no cookies (Supabase session cookies exist)')
assert.match(i18n, /cookieText: '[^']*Supabase/, 'cookie notice must name the Supabase sign-in cookies')
const privacy = read('src/app/privacy/page.tsx')
assert.doesNotMatch(privacy, /keine Cookies|no cookies|لا ملفات تعريف ارتباط/, 'privacy policy must not claim no cookies')

// ── HIGH: media uploads must live in the user's folder + be signed on read ─
const editor = read('src/app/capsule/new/CapsuleEditorContent.tsx')
assert.match(editor, /\$\{user\.id\}\/\$\{capsuleId\}/, 'storage path must start with the auth uid (RLS checks foldername[1])')
assert.doesNotMatch(editor, /getPublicUrl/, 'private bucket needs signed URLs, not public URLs')
const reader = read('src/app/capsule/[id]/page.tsx')
assert.match(reader, /createSignedUrl/, 'reader must sign stored media paths before showing them')

// ── MEDIUM: focus ring must be a solid, strong indicator ──────────────────
const css = read('src/app/globals.css')
assert.doesNotMatch(css, /rgba\(114, 47, 55, 0\.28\)/, 'focus ring must not be the 1.5:1 alpha variant')
assert.match(css, /outline: 2px solid var\(--primary\)/, 'focus ring must be a solid primary outline')

// ── MEDIUM: cron auth must fail closed and compare safely ─────────────────
const cron = read('src/app/api/cron/deliver-capsules/route.ts')
assert.doesNotMatch(cron, /Bearer \$\{process\.env\.CRON_SECRET\}/, 'must not compare against an unset secret')
assert.match(cron, /if \(!cronSecret\)/, 'missing CRON_SECRET must fail closed')
assert.match(cron, /isAuthorizedCronRequest/, 'cron auth must go through the timing-safe helper')

// ── MEDIUM: magic link secrets must be separate ───────────────────────────
const magicLink = read('src/lib/auth/magic-link.ts')
assert.doesNotMatch(magicLink, /MAGIC_LINK_SECRET \|\| process\.env\.CRON_SECRET/, 'magic links must not fall back to CRON_SECRET')

// ── MEDIUM: magic link endpoint needs a rate limit ────────────────────────
const sendMagic = read('src/app/api/auth/send-magic-link/route.ts')
assert.match(sendMagic, /createRateLimiter/, 'magic link endpoint must throttle requests')
assert.match(sendMagic, /status: 429/, 'throttled requests must answer 429')

// ── MEDIUM: raw i18n keys must exist in every language ────────────────────
for (const key of ['editorCharacterCount', 'editorUntitledLetter', 'openPreviewTitle', 'ritualContinue']) {
  assert.ok(count(i18n, new RegExp(`\\b${key}:`, 'g')) >= 3, `${key} must exist in DE, EN and AR`)
}

// ── MEDIUM: saving twice must update the same draft ────────────────────────
assert.match(editor, /const \[draftId, setDraftId\] = useState/, 'draft id must live in state')
assert.match(editor, /setDraftId\(data\.id\)/, 'first save must remember the new draft id')
assert.match(editor, /const draftIdParam = searchParams\.get\('draft'\)/, 'URL param is only the initial value')

// ── MEDIUM: capsule page must never render an empty screen ────────────────
assert.doesNotMatch(reader, /\) : null\}/, 'capsule page must render a preview instead of null')
assert.match(reader, /openPreviewTitle/, 'preview state needs a visible heading')

// ── MEDIUM: toast needs a live region and a named close button ────────────
const toast = read('src/components/Toast.tsx')
assert.match(toast, /aria-live="polite"/, 'toasts must be announced')
assert.match(toast, /aria-label=\{t\('cmdClose'\)\}/, 'toast close button needs a name')

// ── MEDIUM: inputs need ids and error wiring ───────────────────────────────
const input = read('src/components/ui/Input.tsx')
assert.match(input, /useId/, 'input must fall back to a generated id')
assert.match(input, /aria-invalid/, 'input must expose the error state')
assert.match(input, /aria-describedby/, 'input must point at its error text')
const auth = read('src/app/auth/page.tsx')
assert.match(auth, /id="auth-error"/, 'auth error box needs a target id')
assert.match(auth, /aria-describedby=\{error \? 'auth-error' : undefined\}/, 'auth inputs must reference the error box')

// ── LOW: unused dependencies removed ──────────────────────────────────────
const pkg = read('package.json')
for (const dep of ['date-fns', 'zustand', 'three', '@react-three/fiber', '@react-three/drei', '@tiptap/react', '@tiptap/starter-kit', '@tiptap/extension-placeholder']) {
  assert.ok(!pkg.includes(`"${dep}"`), `unused dependency must be removed: ${dep}`)
}

// ── Break: unbreakable 240-char token must wrap in preview and reader ──────
assert.match(editor, /overflowWrap: 'anywhere'/, 'editor preview must wrap unbreakable tokens')
assert.match(reader, /overflowWrap: 'anywhere'/, 'reader letter must wrap unbreakable tokens')

// ── Break: letter title must be HTML-escaped in the email ─────────────────
const email = read('src/lib/email.ts')
assert.match(email, /escapeHtml\(capsule\.title\)/, 'email HTML must escape the user-controlled title')
const emailTemplates = read('src/lib/email-templates.ts')
assert.match(emailTemplates, /escapeHtml\(capsuleTitle\)/, 'reminder/delivered email HTML must escape the user-controlled title')

// ── Break: long capsule lists must skip offscreen work ────────────────────
assert.match(css, /content-visibility: auto/, 'offscreen capsule cards must skip layout/paint')
assert.match(dashboard, /capsule-card/, 'dashboard cards must use the capsule-card class')

// ── Extra: middleware must not crash every route without env ──────────────
const middleware = read('src/middleware.ts')
assert.doesNotMatch(middleware, /NEXT_PUBLIC_SUPABASE_URL!/, 'middleware must not use non-null env assertions')
assert.match(middleware, /if \(!supabaseUrl \|\| !supabaseAnonKey\)/, 'middleware must handle missing Supabase env')

// ── Blast radius: claim before send, never mail twice ─────────────────────
const claimIndex = cron.indexOf('const { data: claimed')
const sendIndex = cron.indexOf('const emailResult = await sendCapsuleEmail')
assert.ok(claimIndex !== -1, 'delivery must claim the capsule atomically')
assert.ok(claimIndex < sendIndex, 'claim must happen BEFORE the mail is sent')
assert.match(cron, /\.is\('sent_at', null\)/, 'claim must be a compare-and-set on sent_at')
assert.match(cron, /reminder_7d_sent_at/, '7-day reminder must be claimed')
assert.match(cron, /reminder_1d_sent_at/, '1-day reminder must be claimed')
assert.equal(
  existsSync(join(root, 'supabase/migrations/20261220000000_reminder_idempotency.sql')),
  true,
  'reminder claim columns need a migration',
)

console.log('audit fixes static checks passed')
