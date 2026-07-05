import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

assert.equal(existsSync(join(root, 'src/lib/i18n.tsx')), true, 'i18n provider must exist')
assert.equal(existsSync(join(root, 'src/components/LanguageSwitcher.tsx')), true, 'language switcher must exist')

const i18n = read('src/lib/i18n.tsx')
assert.match(i18n, /type Locale = 'de' \| 'en' \| 'ar'/, 'must support de, en, ar locales')
assert.match(i18n, /dir: 'rtl'/, 'Arabic must use rtl direction')
assert.match(i18n, /localStorage/, 'language choice must persist')
assert.match(i18n, /html\.dir/, 'document direction must update')

const layout = read('src/app/layout.tsx')
assert.match(layout, /I18nProvider/, 'layout must wrap app in I18nProvider')

// The switcher lives in each page header (not floating globally over content).
const switcher = read('src/components/LanguageSwitcher.tsx')
assert.doesNotMatch(switcher, /fixed/, 'language switcher must be inline in page headers, never floating')
assert.match(switcher, /aria-expanded/, 'language switcher dropdown must be accessible')
for (const page of [
  'src/app/page.tsx',
  'src/app/auth/page.tsx',
  'src/app/dashboard/page.tsx',
  'src/app/faq/page.tsx',
  'src/app/impressum/page.tsx',
  'src/app/capsule/[id]/page.tsx',
]) {
  assert.match(read(page), /LanguageSwitcher/, `${page} must offer the language switcher in its header`)
}

const home = read('src/app/page.tsx')
assert.match(home, /useI18n/, 'home must use translations')

const ritual = read('src/components/ritual/TimeKeyRitual.tsx')
assert.match(ritual, /useI18n/, 'ritual must use translations')

const email = read('src/lib/email.ts')
assert.match(email, /ar:/, 'delivery email must include Arabic')

console.log('i18n static checks passed')
