import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

const editor = read('src/app/capsule/new/CapsuleEditorContent.tsx')
assert.match(editor, /10 \* 60 \* 1000/, 'sealed letters should keep a 10 minute edit window')
// Year 9999, not the JS max date: Postgres timestamptz overflows on the timezone shift.
assert.match(editor, /const FAR_FUTURE_ISO = new Date\('9999-12-31/, 'delete lock should be effectively disabled when sealing')
assert.match(editor, /lock_delete_at: FAR_FUTURE_ISO/, 'delete lock should use the far-future constant')

const dashboard = read('src/app/dashboard/page.tsx')
assert.match(dashboard, /canEditCapsule/, 'dashboard should decide whether a sealed letter is still editable')
assert.match(dashboard, /Date\.now\(\) - sealedAt <= 10 \* 60 \* 1000/, 'dashboard edit window should be 10 minutes after sealing')
assert.doesNotMatch(dashboard, /lockWindow/, 'dashboard must not extend sealed editing beyond the 10 minute window')
assert.match(dashboard, /setDeleteConfirm\(capsule\.id\)/, 'dashboard should expose delete on letter cards')
assert.match(dashboard, /BrandLogo size="md"/, 'dashboard should use the central branded logo')
assert.doesNotMatch(dashboard, /Feather/, 'dashboard should not use the old generic feather logo')

const apiCreate = read('src/app/api/capsules/route.ts')
assert.match(apiCreate, /10 \* 60 \* 1000/, 'API-created capsules should also use a 10 minute edit lock')
assert.match(apiCreate, /new Date\('9999-12-31/, 'API-created capsules should remain deletable')

const apiById = read('src/app/api/capsules/[id]/route.ts')
assert.doesNotMatch(apiById, /Löschen ist nicht mehr möglich/, 'API delete should not reject because of lock_delete_at')
assert.match(apiById, /status !== 'draft' && existingCapsule\.status !== 'scheduled'/, 'API edit should allow drafts and briefly editable scheduled letters')
assert.match(apiById, /isSealedEditWindowClosed/, 'API should enforce the sealed 10 minute edit window from scheduled_at')
assert.match(apiById, /Date\.now\(\) - sealedAt > 10 \* 60 \* 1000/, 'API edit window should not exceed 10 minutes')

const logo = read('src/components/BrandLogo.tsx')
assert.match(logo, /<svg/, 'brand logo should be a custom mark')
assert.match(logo, /rect x="0" y="0" width="39" height="28"/, 'brand mark should visibly include an envelope')
assert.match(logo, /translate\(42 3\) rotate\(9 16 22\)/, 'brand mark should visibly include a feather beside the envelope')
assert.doesNotMatch(logo, /rounded-2xl flex items-center justify-center/, 'brand mark should not look like a generic app badge')
assert.doesNotMatch(logo, />\s*M\s*</, 'brand mark must not read as an M monogram')

const css = read('src/app/globals.css')
assert.match(css, /cursor: url\("data:image\/svg\+xml/, 'site should use a branded feather cursor')

console.log('edit/delete/brand static checks passed')
