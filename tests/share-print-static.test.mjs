import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

const dashboard = read('src/app/dashboard/page.tsx')
assert.match(dashboard, /Share2/, 'dashboard cards should expose sharing, not hidden test delivery')
assert.match(dashboard, /handleShareCapsule/, 'dashboard should use the Web Share API when available')
assert.match(dashboard, /handlePrintCapsule/, 'dashboard should offer print/PDF action')
assert.match(dashboard, /\/capsule\/\$\{capsuleId\}\?print=1/, 'print action should open the dedicated print view')
assert.doesNotMatch(dashboard, /handleTestDelivery|trigger-delivery|testingDelivery/, 'dashboard must not expose test delivery as a user action')

const capsule = read('src/app/capsule/[id]/page.tsx')
assert.match(capsule, /isPrintMode/, 'capsule page should support a print mode')
assert.match(capsule, /window\.print/, 'print mode should trigger the browser print dialog')
assert.match(capsule, /mfm-print-letter-content/, 'print mode should mark the letter body for print sizing')

const css = read('src/app/globals.css')
assert.match(css, /@page/, 'print CSS should define page size')
assert.match(css, /size: A4/, 'print CSS should target one A4 page')
// A printed letter may span several pages: the print rules must never clip it.
const printBlock = css.slice(css.indexOf('@media print'), css.indexOf('@media print') + 400)
assert.doesNotMatch(printBlock, /overflow: hidden|max-height/, 'print CSS must not clip long letters')

const i18n = read('src/lib/i18n.tsx')
assert.match(i18n, /dashPrintPdf/, 'share menu copy should be translated')
assert.match(i18n, /PDF \/ طباعة/, 'Arabic print copy should be present')

console.log('share and print static checks passed')
