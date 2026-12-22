// Every key of the German dictionary must exist in EN and AR: the runtime
// falls back to German silently, so a gap would only show up as mixed-language
// UI. The dictionaries are flat objects inside lib/i18n.tsx.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const source = readFileSync(join(root, 'src/lib/i18n.tsx'), 'utf8')
const body = source.slice(source.indexOf('const translations'))

const locales = ['de', 'en', 'ar']
const markers = locales.map((locale) => body.indexOf(`\n  ${locale}: {`))
for (const [i, marker] of markers.entries()) {
  assert.ok(marker >= 0, `${locales[i]} dictionary must exist`)
}
const endOfTranslations = body.indexOf('\n}')

function keysOf(index) {
  const start = markers[index]
  const next = markers.filter((m) => m > start).sort((a, b) => a - b)[0] ?? endOfTranslations
  const block = body.slice(start, next)
  return new Set([...block.matchAll(/^\s{4}([A-Za-z0-9_]+):/gm)].map((m) => m[1]))
}

const de = keysOf(0)
const en = keysOf(1)
const ar = keysOf(2)
assert.ok(de.size > 300, `expected a substantial dictionary, got ${de.size} keys`)

for (const [locale, keys] of [['en', en], ['ar', ar]]) {
  const missing = [...de].filter((k) => !keys.has(k))
  assert.deepEqual(missing, [], `${locale} is missing keys: ${missing.join(', ')}`)
  const extra = [...keys].filter((k) => !de.has(k))
  assert.deepEqual(extra, [], `${locale} has keys German does not: ${extra.join(', ')}`)
}

console.log(`i18n parity checks passed (${de.size} keys × ${locales.length} locales)`)
