import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

const route = read('src/app/api/ai/polish/route.ts')
assert.match(route, /OPENROUTER_API_KEY/, 'AI route must use OpenRouter API key')
assert.match(route, /https:\/\/openrouter\.ai\/api\/v1\/chat\/completions/, 'AI route must call OpenRouter chat completions')
assert.match(route, /OPENROUTER_MODEL/, 'AI model should be configurable')
assert.match(route, /DEFAULT_FREE_MODEL = '[-a-z0-9/.:]+:free'/, 'AI route must default to an OpenRouter free model')
assert.match(route, /HTTP-Referer/, 'OpenRouter request should include site referer')
assert.doesNotMatch(route, /REPLICATE_API_TOKEN|api\.replicate\.com|demoFallbacks|Sauber poliert|Cleaned up gently|تم تحسينه بلطف/, 'AI route must not silently return fake demo output')
assert.match(route, /Ich konnte gerade nicht helfen/, 'AI route should return a user-safe failure message')

const editor = read('src/app/capsule/new/CapsuleEditorContent.tsx')
assert.match(editor, /errorText/, 'AI UI should surface a warm failure state')
assert.match(editor, /aiTryAgain/, 'AI UI should use translated retry copy')
assert.doesNotMatch(editor, /\/\/ silent/, 'AI UI should not fail silently')

const i18n = read('src/lib/i18n.tsx')
assert.match(i18n, /aiTryAgain: 'Ich konnte gerade nicht sauber helfen/, 'German AI retry copy must exist')
assert.match(i18n, /aiTryAgain: 'I could not help cleanly/, 'English AI retry copy must exist')
assert.match(i18n, /aiTryAgain: 'لم أستطع المساعدة/, 'Arabic AI retry copy must exist')

console.log('ai openrouter static checks passed')
