import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

for (const path of ['src/app/privacy/page.tsx', 'src/app/impressum/page.tsx', 'src/app/faq/page.tsx']) {
  assert.equal(existsSync(join(root, path)), true, `${path} must exist`)
  const source = read(path)
  assert.match(source, /BrandLogo/, `${path} must carry the brand`)
  assert.match(source, /href="\/"/, `${path} must link back home`)
  assert.match(source, /href="\/dashboard"/, `${path} must link to dashboard`)
}

const privacy = read('src/app/privacy/page.tsx')
assert.match(privacy, /Vercel/, 'privacy page must explain hosting provider')
assert.match(privacy, /Supabase/, 'privacy page must explain database/auth provider')
assert.match(privacy, /Resend/, 'privacy page must explain transactional email provider')
assert.match(privacy, /local storage|lokale Speicherung|التخزين المحلي/i, 'privacy page must explain local browser storage')

const i18n = read('src/lib/i18n.tsx')
assert.match(i18n, /§ 5 DDG/, 'impressum copy must use the current DDG label')
assert.doesNotMatch(i18n, /§ 5 TMG/, 'impressum copy must not use the old TMG label')

console.log('legal brand static checks passed')
