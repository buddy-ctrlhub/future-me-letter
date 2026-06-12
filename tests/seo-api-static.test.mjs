import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const read = (file) => readFileSync(join(root, file), 'utf8')
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

const layout = read('src/app/layout.tsx')
const authPage = read('src/app/auth/page.tsx')
const sendMagic = read('src/app/api/auth/send-magic-link/route.ts')
const verifyMagic = read('src/app/api/auth/verify-magic-link/route.ts')

assert(layout.includes("metadataBase: new URL('https://www.messagefutureme.xyz')"), 'Metadata should use the production domain.')
assert(layout.includes('Letters to your future self'), 'Metadata should not be German-only.')
assert(layout.includes('رسالة إلى نفسي في المستقبل'), 'Metadata should include Arabic discovery keywords.')
assert(layout.includes('alternateLocale'), 'OpenGraph should include alternate locales.')

assert(authPage.includes("lower.includes('invalid api key')"), 'Auth UI should hide provider API-key errors.')
assert(authPage.includes("t('authSendError')"), 'Auth UI should map send failures to localized copy.')

assert(sendMagic.includes('publicErrors'), 'Send magic-link API should return public-safe errors.')
assert(!sendMagic.includes("error.message || 'E-Mail konnte nicht gesendet werden'"), 'Send magic-link API should not expose raw Resend errors.')
assert(!sendMagic.includes('return NextResponse.json({ error: error.message }'), 'Send magic-link API should not expose raw catch errors.')

assert(verifyMagic.includes('publicVerifyErrors'), 'Verify magic-link API should return public-safe errors.')
assert(!verifyMagic.includes('const reason = suErr?.message'), 'Verify magic-link API should not expose internal auth reasons.')
assert(!verifyMagic.includes('return NextResponse.json({ error: error.message }'), 'Verify magic-link API should not expose raw catch errors.')

console.log('seo-api-static checks passed')
