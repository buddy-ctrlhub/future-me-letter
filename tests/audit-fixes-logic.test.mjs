// Behaviour checks for the pure helpers introduced by the audit fixes.
// Compiles the TS helper with the TypeScript compiler and runs it in a vm,
// the same pattern as tests/magic-link-token.test.mjs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import ts from 'typescript'

const root = process.cwd()

function loadModule(path, env = {}) {
  const source = readFileSync(join(root, path), 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText

  const sandbox = {
    exports: {},
    module: { exports: {} },
    require: createRequire(import.meta.url),
    process: { env },
    Buffer,
    Date,
    URL,
    console,
    setTimeout,
    clearTimeout,
  }
  sandbox.exports = sandbox.module.exports
  vm.runInNewContext(compiled, sandbox, { filename: path })
  return sandbox.module.exports
}

// ── Rate limiter: 3 per minute per key, independent keys, window resets ───
const { createRateLimiter } = loadModule('src/lib/rate-limit.ts')
const check = createRateLimiter({ limit: 3, windowMs: 60_000 })
assert.equal(check('ip-a:mail@x.de', 0).allowed, true)
assert.equal(check('ip-a:mail@x.de', 1).allowed, true)
assert.equal(check('ip-a:mail@x.de', 2).allowed, true)
const blocked = check('ip-a:mail@x.de', 3)
assert.equal(blocked.allowed, false, 'fourth request inside the window must be blocked')
assert.ok(blocked.retryAfterMs > 0, 'blocked request must say when to retry')
assert.equal(check('ip-b:mail@x.de', 3).allowed, true, 'other keys are independent')
assert.equal(check('ip-a:mail@x.de', 60_001).allowed, true, 'window must reset')

// ── Cron auth: fail closed, timing-safe, no "Bearer undefined" ────────────
const { isAuthorizedCronRequest } = loadModule('src/lib/cron-auth.ts')
assert.equal(isAuthorizedCronRequest('Bearer s3cret', 's3cret'), true)
assert.equal(isAuthorizedCronRequest('Bearer wrong', 's3cret'), false)
assert.equal(isAuthorizedCronRequest('Bearer undefined', undefined), false, 'unset secret must never authorize')
assert.equal(isAuthorizedCronRequest('Bearer undefined', ''), false, 'empty secret must never authorize')
assert.equal(isAuthorizedCronRequest(null, 's3cret'), false)
assert.equal(isAuthorizedCronRequest('s3cret', 's3cret'), false, 'scheme is required')

// ── HTML escaping for user-controlled email content ──────────────────────
const { escapeHtml } = loadModule('src/lib/html.ts')
assert.equal(escapeHtml('<script>alert("x")&</script>'), '&lt;script&gt;alert(&quot;x&quot;)&amp;&lt;/script&gt;')
assert.equal(escapeHtml(`Tom & Jerry's`), 'Tom &amp; Jerry&#39;s')
assert.equal(escapeHtml('Dein Brief <3'), 'Dein Brief &lt;3')

// ── Magic link secrets: token and password secrets are separate ──────────
const cronOnly = loadModule('src/lib/auth/magic-link.ts', { CRON_SECRET: 'shared' })
assert.throws(() => cronOnly.generateMagicToken('a@b.c'), /MAGIC_LINK_SECRET/, 'CRON_SECRET must not sign magic links')

const magicOnly = loadModule('src/lib/auth/magic-link.ts', { MAGIC_LINK_SECRET: 'magic' })
assert.match(magicOnly.generateMagicToken('a@b.c'), /^[^.]+\./, 'token must work with its own secret')
assert.throws(() => magicOnly.deriveMagicPassword('a@b.c'), /MAGIC_LINK_PASSWORD_SECRET/, 'password derivation needs its own secret')

const bothSecrets = loadModule('src/lib/auth/magic-link.ts', {
  MAGIC_LINK_SECRET: 'magic',
  MAGIC_LINK_PASSWORD_SECRET: 'password',
})
assert.match(bothSecrets.deriveMagicPassword('a@b.c'), /\d/, 'derived password keeps the Supabase policy shape')

console.log('audit fixes logic checks passed')
