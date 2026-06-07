import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

const ritualPath = 'src/components/ritual/TimeKeyRitual.tsx'
assert.equal(existsSync(join(root, ritualPath)), true, 'TimeKeyRitual component must exist')

const ritual = read(ritualPath)
assert.match(ritual, /data-testid="time-key-ritual"/, 'ritual root needs a stable test id')
assert.match(ritual, /data-testid="wax-stage"/, 'sealing needs a wax-first stage')
assert.match(ritual, /data-testid="key-stage"/, 'ritual needs a key lock/unlock stage')
assert.match(ritual, /onPointerDown/, 'ritual must be active, not passive animation only')

const editor = read('src/app/capsule/new/CapsuleEditorContent.tsx')
assert.match(editor, /TimeKeyRitual/, 'editor must use the time key ritual before final sealing')
assert.match(editor, /mode="seal"/, 'editor must use seal mode')

const reader = read('src/app/capsule/[id]/page.tsx')
assert.match(reader, /TimeKeyRitual/, 'reader must use the time key ritual before revealing')
assert.match(reader, /mode="unlock"/, 'reader must use unlock mode')
assert.doesNotMatch(reader, /SealFragment/, 'reader should not use tap-to-break seal anymore')
assert.match(reader, /min-h-screen relative overflow-hidden mfm-page/, 'reader page must clip decorative glow overflow on mobile')

const dashboard = read('src/app/dashboard/page.tsx')
assert.doesNotMatch(dashboard, /Vault Lab|vNext|Roadmap|Chronik 1270/, 'dashboard must not show lab/roadmap branding clutter')

const home = read('src/app/page.tsx')
assert.doesNotMatch(home, /Brand Film|Film Session|21st Inspired|Roadmap|vNext|Brand World|Phone App Soon/, 'home must not show internal showcase copy')

console.log('ritual static checks passed')
