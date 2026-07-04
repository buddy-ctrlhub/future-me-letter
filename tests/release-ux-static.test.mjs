import fs from 'node:fs'
import assert from 'node:assert/strict'

const dashboard = fs.readFileSync('src/app/dashboard/page.tsx', 'utf8')
const home = fs.readFileSync('src/app/page.tsx', 'utf8')
const editor = fs.readFileSync('src/app/capsule/new/CapsuleEditorContent.tsx', 'utf8')

// Dashboard: a single focused letters list (the old multi-tab layout was retired).
for (const key of ['dashWillkommen', 'dashTitleLetters', 'dashNewLetter', 'dashEmptyTitle']) {
  assert.match(dashboard, new RegExp(key), `dashboard should preserve translated structure key: ${key}`)
}
assert.match(dashboard, /canEditCapsule/, 'dashboard must keep the seal/edit lock logic')
assert.doesNotMatch(dashboard, /\bRocket\b/, 'dashboard must not use roadmap/deploy rocket language or iconography')

// Home: public landing links the core pages and never exposes test mode.
for (const route of ['/faq', '/privacy', '/auth', '/capsule/new']) {
  assert.match(home, new RegExp(`href="${route}"`), `home should link ${route}`)
}
assert.doesNotMatch(home, /dashboard\?test=1/, 'home must not link the dev test mode')

for (const key of ['homeHowTitle', 'homeFinalTitle']) {
  assert.match(home, new RegExp(key), `home should preserve translated release landing key: ${key}`)
}

// Editor: stable test ids for the writing flow, no internal demo labels.
assert.match(editor, /data-testid="letter-content"/, 'editor needs stable letter content test id')
assert.match(editor, /data-testid="media-upload"/, 'editor needs stable media upload test id')
assert.match(editor, /data-testid="voice-memo-open"/, 'editor needs stable voice memo test id')
assert.doesNotMatch(editor, /t\('editorDemo'\)/, 'editor hero should not expose internal demo labels in the emotional writing flow')

console.log('release UX static checks passed')
