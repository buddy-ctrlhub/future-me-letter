import { timingSafeEqual } from 'node:crypto'

/**
 * Constant-time check of the cron Authorization header.
 * Fails closed: without a configured secret nothing is authorized
 * (otherwise the header "Bearer undefined" would match an unset secret).
 */
export function isAuthorizedCronRequest(authorization: string | null, secret: string | undefined): boolean {
  if (!secret || !authorization) return false

  const expected = Buffer.from(`Bearer ${secret}`)
  const actual = Buffer.from(authorization)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
