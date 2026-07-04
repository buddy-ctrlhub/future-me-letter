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
assert.match(layout, /LanguageSwitcher/, 'layout must render LanguageSwitcher')

const switcher = read('src/components/LanguageSwitcher.tsx')
assert.doesNotMatch(switcher, /bottom-4 left-1\/2/, 'mobile language switcher must not float over the main product content')
assert.match(switcher, /bottom-4 left-4/, 'language switcher lives in the bottom corner where it never collides with headers or heroes')

const home = read('src/app/page.tsx')
assert.match(home, /useI18n/, 'home must use translations')

const ritual = read('src/components/ritual/TimeKeyRitual.tsx')
assert.match(ritual, /useI18n/, 'ritual must use translations')

const email = read('src/lib/email.ts')
assert.match(email, /ar:/, 'delivery email must include Arabic')

console.log('i18n static checks passed')
