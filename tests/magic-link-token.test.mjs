import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import ts from 'typescript'

const root = process.cwd()
const helperPath = join(root, 'src/lib/auth/magic-link.ts')
const magicPagePath = join(root, 'src/app/auth/magic/page.tsx')

assert.equal(existsSync(helperPath), true, 'magic link helper must exist')
assert.equal(existsSync(magicPagePath), true, 'magic link page must exist')

const source = readFileSync(helperPath, 'utf8')
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText

const sandbox = {
  exports: {},
  module: { exports: {} },
  Buffer,
  Date,
  URL,
}
sandbox.exports = sandbox.module.exports

vm.runInNewContext(compiled, sandbox, { filename: helperPath })

const { generateMagicToken, parseMagicToken, deriveMagicPassword } = sandbox.module.exports
const email = 'teen.tester@example.com'
const now = 1780970000000

const currentToken = generateMagicToken(email, now)
assert.equal(JSON.stringify(parseMagicToken(currentToken, now + 1000)), JSON.stringify({ email }), 'current token format must parse')

const legacyRaw = JSON.stringify({ e: email, t: now.toString(36) })
const legacyToken = Buffer.from(legacyRaw, 'utf8').toString('base64url')
assert.equal(JSON.stringify(parseMagicToken(legacyToken, now + 1000)), JSON.stringify({ email }), 'legacy token format must parse')

assert.equal(parseMagicToken(currentToken, now + 3600001), null, 'expired token must be rejected')
assert.match(deriveMagicPassword(email), /[A-Z].*[a-z]|[a-z].*[A-Z]/, 'derived password needs mixed case')
assert.match(deriveMagicPassword(email), /\d/, 'derived password needs a digit')

const magicPage = readFileSync(magicPagePath, 'utf8')
assert.match(magicPage, /@\/lib\/supabase\/client/, 'magic page must use the app browser client so sessions persist for dashboard')
assert.match(magicPage, /sb-mspdbqsrzgncrmbtzjse-auth-token/, 'magic page must persist the session under Supabase storage key')
assert.match(magicPage, /currentSession/, 'magic page must use Supabase v2 storage shape')
assert.match(magicPage, /expiresAt/, 'magic page must store the Supabase session expiry')
assert.match(magicPage, /localStorage\.setItem/, 'magic page must have a browser storage fallback')

console.log('magic link token checks passed')
