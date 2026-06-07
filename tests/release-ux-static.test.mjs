import fs from 'node:fs'
import assert from 'node:assert/strict'

const dashboard = fs.readFileSync('src/app/dashboard/page.tsx', 'utf8')
const home = fs.readFileSync('src/app/page.tsx', 'utf8')
const editor = fs.readFileSync('src/app/capsule/new/CapsuleEditorContent.tsx', 'utf8')

for (const tab of ['overview', 'timeline', 'letters', 'write', 'media', 'memos', 'faq', 'release']) {
  assert.match(dashboard, new RegExp(`id: '${tab}'`), `dashboard should expose ${tab} tab`)
}

for (const key of ['dashWelcome', 'dashTimelineTitle', 'dashNewCapsule']) {
  assert.match(dashboard, new RegExp(key), `dashboard should preserve translated structure key: ${key}`)
}

for (const route of ['/faq', '/privacy', '/dashboard?test=1']) {
  assert.match(home, new RegExp(`href="${route.replace('?', '\\?')}"`), `home should link ${route}`)
}

for (const key of ['homeHowTitle', 'homeFinalTitle', 'homeToDashboard']) {
  assert.match(home, new RegExp(key), `home should preserve translated release landing key: ${key}`)
}

assert.match(home, /motion\/heygen-ritual-teaser\.mp4/, 'home should use one visible HeyGen motion asset')
assert.doesNotMatch(home, /motion\/mfm-brand-film\.mp4/, 'home should not stack duplicate motion videos')

assert.match(editor, /data-testid="letter-content"/, 'editor needs stable letter content test id')
assert.match(editor, /data-testid="media-upload"/, 'editor needs stable media upload test id')
assert.match(editor, /data-testid="voice-memo-open"/, 'editor needs stable voice memo test id')
assert.doesNotMatch(editor, /t\('editorDemo'\)/, 'editor hero should not expose internal demo labels in the emotional writing flow')
assert.doesNotMatch(dashboard, /\bRocket\b/, 'dashboard checklist must not use roadmap/deploy rocket language or iconography')
assert.match(dashboard, /labelKey: 'tabRelease', icon: CheckCircle2/, 'dashboard final checklist should use a quiet check icon')

console.log('release UX static checks passed')
