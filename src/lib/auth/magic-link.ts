const ONE_HOUR_MS = 3600000

export function generateMagicToken(email: string, now = Date.now()): string {
  const emailEnc = Buffer.from(email, 'utf8').toString('base64url')
  const ts = now.toString(36)
  return `${emailEnc}.${ts}`
}

export function parseMagicToken(token: string, now = Date.now()): { email: string } | null {
  return parseCurrentToken(token, now) ?? parseLegacyToken(token, now)
}

export function deriveMagicPassword(email: string): string {
  const hash = Buffer.from(`mfm_${email}`, 'utf8')
    .toString('base64url')
    .substring(0, 16)
    .replace(/[^a-zA-Z0-9]/g, 'x')

  return `${hash}Aa1!`
}

function isFresh(ts: number, now: number): boolean {
  return Number.isFinite(ts) && now - ts >= 0 && now - ts <= ONE_HOUR_MS
}

function parseCurrentToken(token: string, now: number): { email: string } | null {
  try {
    const dot = token.lastIndexOf('.')
    if (dot < 0) return null

    const email = Buffer.from(token.substring(0, dot), 'base64url').toString('utf8')
    const ts = parseInt(token.substring(dot + 1), 36)

    if (!isFresh(ts, now) || !email.includes('@')) return null
    return { email }
  } catch {
    return null
  }
}

function parseLegacyToken(token: string, now: number): { email: string } | null {
  try {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/')
    const raw = Buffer.from(normalized, 'base64').toString('utf8')
    const data = JSON.parse(raw)
    const email = typeof data.e === 'string' ? data.e : ''
    const ts = parseInt(String(data.t), 36)

    if (!isFresh(ts, now) || !email.includes('@')) return null
    return { email }
  } catch {
    return null
  }
}
