import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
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
  require: createRequire(import.meta.url),
  process: { env: { MAGIC_LINK_SECRET: 'test-secret-for-static-checks', MAGIC_LINK_PASSWORD_SECRET: 'test-password-secret' } },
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
assert.equal(JSON.stringify(parseMagicToken(currentToken, now + 1000)), JSON.stringify({ email }), 'signed token must parse')

assert.equal(parseMagicToken(currentToken, now + 3600001), null, 'expired token must be rejected')

// Tokens must be HMAC-signed: anything an attacker can build from the email
// alone has to be rejected, otherwise any account can be taken over.
const forgedUnsigned = `${Buffer.from(email, 'utf8').toString('base64url')}.${now.toString(36)}`
assert.equal(parseMagicToken(forgedUnsigned, now + 1000), null, 'unsigned token must be rejected')

const forgedLegacy = Buffer.from(JSON.stringify({ e: email, t: now.toString(36) }), 'utf8').toString('base64url')
assert.equal(parseMagicToken(forgedLegacy, now + 1000), null, 'legacy unsigned token must be rejected')

const tampered = currentToken.replace(/\.[^.]+$/, '.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')
assert.equal(parseMagicToken(tampered, now + 1000), null, 'token with wrong signature must be rejected')

assert.match(deriveMagicPassword(email), /[A-Z].*[a-z]|[a-z].*[A-Z]/, 'derived password needs mixed case')
assert.match(deriveMagicPassword(email), /\d/, 'derived password needs a digit')
assert.doesNotMatch(
  Buffer.from(`mfm_${email}`, 'utf8').toString('base64url'),
  new RegExp(deriveMagicPassword(email).substring(0, 12)),
  'derived password must not be computable from the email alone'
)

const magicPage = readFileSync(magicPagePath, 'utf8')
const verifyRoute = readFileSync(join(root, 'src/app/api/auth/verify-magic-link/route.ts'), 'utf8')
assert.match(magicPage, /window\.location\.replace\('\/dashboard'\)/, 'magic page must hard-redirect to dashboard after login')
// The verify response sets httpOnly cookies; tokens must never be handed to the page.
assert.doesNotMatch(magicPage, /localStorage\.setItem/, 'magic page must not persist tokens itself')
assert.doesNotMatch(magicPage, /access_token/, 'token must never reach the page')
assert.doesNotMatch(verifyRoute, /NextResponse\.json\(\{[^}]*access_token/s, 'verify response must not expose tokens in its body')
assert.match(verifyRoute, /magic_tokens/, 'magic tokens must be single-use')

console.log('magic link token checks passed')
