import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

const editor = read('src/app/capsule/new/CapsuleEditorContent.tsx')
assert.match(editor, /dateSectionRef/, 'editor should know where the date step begins')
assert.match(editor, /sealSectionRef/, 'editor should know where the seal action begins')
assert.match(editor, /scrollIntoView\(\{ behavior: 'smooth'/, 'editor should guide users smoothly to the next step')
assert.match(editor, /content\.trim\(\)\.length >= 40/, 'editor should advance after a meaningful amount of writing')
assert.match(editor, /editorReturnMoment/, 'date UI should be branded as a return moment')
assert.match(editor, /\['09:00', '12:00', '18:00', '23:00'\]/, 'date UI should offer branded time anchors')
assert.match(editor, /getCalendarDays/, 'editor should render its own branded calendar')
assert.match(editor, /normalizeTimeInput/, 'editor should use a custom branded time field')
assert.match(editor, /getSafeDeliveryTime/, 'editor should normalize partial custom time input before using it')
assert.match(editor, /getDeliveryDateTime/, 'editor should create delivery Date objects through a safe helper')
assert.doesNotMatch(editor, /new Date\(`\$\{deliveryDate\}T\$\{deliveryTime\}`\)/, 'editor must not build dates from raw partial time input')
assert.doesNotMatch(editor, /type="date"/, 'editor should not show the native browser date picker')
assert.doesNotMatch(editor, /type="time"/, 'editor should not show the native browser time picker')

const i18n = read('src/lib/i18n.tsx')
assert.match(i18n, /editorReturnMoment/, 'return moment copy must be translated')
assert.match(i18n, /لحظة العودة/, 'Arabic return moment copy must be present')
assert.match(i18n, /editorTimeTender/, 'time selection should include warm supportive copy')

const logo = read('src/components/BrandLogo.tsx')
assert.doesNotMatch(logo, /Feather/, 'brand logo should not use the generic feather icon')
assert.match(logo, /radial-gradient/, 'brand logo should feel like a wax/time mark')
assert.match(logo, /rotate\(-7 22 15\)/, 'brand logo should show a lightly tilted letter')
assert.match(logo, /rotate\(9 16 22\)/, 'brand logo should place a feather beside the letter')

console.log('editor flow static checks passed')
