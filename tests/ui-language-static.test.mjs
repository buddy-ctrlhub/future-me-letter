import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const read = (file) => readFileSync(join(root, file), 'utf8')
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

const magic = read('src/app/auth/magic/page.tsx')
const ritual = read('src/components/ritual/TimeKeyRitual.tsx')
const editor = read('src/app/capsule/new/CapsuleEditorContent.tsx')
const dashboard = read('src/app/dashboard/page.tsx')
const auth = read('src/app/auth/page.tsx')
const aiRoute = read('src/app/api/ai/polish/route.ts')
const openPage = read('src/app/capsule/[id]/page.tsx')
const i18n = read('src/lib/i18n.tsx')

assert(magic.includes('useI18n'), 'Magic link page should use i18n.')
assert(magic.includes('setLocale(language)'), 'Magic link page should apply the URL language before verifying.')
assert(magic.includes('locale !== language'), 'Magic link page should wait for the requested locale before showing status text.')
assert(magic.includes("t('magicLoadingTitle')"), 'Magic link loading text should be translated.')
assert(magic.includes("t('magicInvalidTitle')"), 'Magic link invalid title should be translated.')
assert(!/Du wirst angemeldet|Du wirst weitergeleitet|Zum Login|Verbindungsfehler/.test(magic), 'Magic link page still has hardcoded German UI text.')

assert(ritual.includes("t('ritualInsertHeadline')"), 'Ritual insert headline should be translated.')
assert(ritual.includes("t('ritualStampInstruction')"), 'Ritual stamp instruction should be translated.')
assert(ritual.includes("t('ritualStampAria')"), 'Ritual stamp aria label should be translated.')
assert(ritual.includes("t('ritualLetterGreeting')"), 'Ritual sample letter greeting should be translated.')
assert(ritual.includes("t('ritualBreakWaxHeadline')"), 'Opening ritual should translate wax-breaking headline.')
assert(ritual.includes("t('ritualPullLetterInstruction')"), 'Opening ritual should translate pulling-the-letter instruction.')
assert(!/Schieb dein|Zieh die|Drück das Siegel|Versiegelungsritual|Datumsstempel aufdrücken/.test(ritual), 'Ritual still has hardcoded German UI text.')
assert(!/Lieber Zukunfts-Ich/.test(ritual), 'Ritual sample letter greeting is still hardcoded.')

assert(editor.includes("t('editorUntitledLetter')"), 'Editor draft title should be translated.')
assert(editor.includes("t('editorPreciseDate')"), 'Editor exact date label should be translated.')
assert(editor.includes("t('editorDeliveryPreviewLine'"), 'Editor delivery preview line should be translated.')
assert(!/Präzises Datum|Uhrzeit|Unbenannter Brief|Konnte Entwurf|Zeichen/.test(editor), 'Editor still has hardcoded German UI text.')

assert(!dashboard.includes("{t('dashDeliveryTestError')}"), 'Dashboard must not render a delivery error unconditionally.')
assert(dashboard.includes("t('dashDeleteError')"), 'Dashboard delete error should be translated.')
assert(auth.includes("t('authSendError')"), 'Auth send fallback should be translated.')
assert(editor.includes('language: locale'), 'Editor AI helper should send the selected language.')
assert(aiRoute.includes("type Language = 'de' | 'en' | 'ar'"), 'AI polish route should support all UI languages.')
assert(aiRoute.includes('prompts[safeLanguage][safeAction]'), 'AI polish route should choose prompts by language.')
assert(openPage.includes("t('openImageAlt'"), 'Opened capsule image alt text should be translated.')

for (const key of [
  'magicLoadingTitle',
  'magicInvalidTitle',
  'editorPreciseDate',
  'editorDeliveryPreviewLine',
  'ritualInsertHeadline',
  'ritualStampAria',
  'ritualLetterGreeting',
  'ritualBreakWaxHeadline',
  'ritualPullLetterInstruction',
  'homeLoginAndStart',
  'openImageAlt',
  'dashDeliveryTestError',
  'authSendError',
]) {
  const count = (i18n.match(new RegExp(`${key}:`, 'g')) || []).length
  assert(count === 3, `${key} should exist in all 3 locales, found ${count}.`)
}

console.log('ui-language-static checks passed')
