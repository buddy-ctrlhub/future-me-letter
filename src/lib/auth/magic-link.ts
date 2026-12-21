import { createHmac, timingSafeEqual } from 'node:crypto'

const ONE_HOUR_MS = 3600000

// Token signing and password derivation use SEPARATE secrets: a leak of one
// must never compromise the other (the old code fell back to CRON_SECRET).
type SecretName = 'MAGIC_LINK_SECRET' | 'MAGIC_LINK_PASSWORD_SECRET'

function getSecret(name: SecretName): string {
  const secret = process.env[name]
  if (!secret) {
    throw new Error(`${name} must be set`)
  }
  return secret
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret('MAGIC_LINK_SECRET')).update(payload).digest('base64url')
}

export function generateMagicToken(email: string, now = Date.now()): string {
  const emailEnc = Buffer.from(email, 'utf8').toString('base64url')
  const ts = now.toString(36)
  const payload = `${emailEnc}.${ts}`
  return `${payload}.${sign(payload)}`
}

export function parseMagicToken(token: string, now = Date.now()): { email: string } | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null

    const [emailEnc, ts36, signature] = parts
    const expected = Buffer.from(sign(`${emailEnc}.${ts36}`))
    const actual = Buffer.from(signature)
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null

    const email = Buffer.from(emailEnc, 'base64url').toString('utf8')
    const ts = parseInt(ts36, 36)
    if (!isFresh(ts, now) || !email.includes('@')) return null

    return { email }
  } catch {
    return null
  }
}

// Fallback credential for accounts created through magic links. Derived with a
// dedicated password secret (never the token/CRON secret), so it cannot be
// computed from the email address alone nor from a leaked token secret.
export function deriveMagicPassword(email: string): string {
  const hash = createHmac('sha256', getSecret('MAGIC_LINK_PASSWORD_SECRET'))
    .update(`mfm-password:${email.toLowerCase()}`)
    .digest('base64url')
    .replace(/[^a-zA-Z0-9]/g, 'x')
    .substring(0, 24)

  return `${hash}Aa1!`
}

function isFresh(ts: number, now: number): boolean {
  return Number.isFinite(ts) && now - ts >= 0 && now - ts <= ONE_HOUR_MS
}
