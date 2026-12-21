import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')

const magic = read('src/app/api/auth/send-magic-link/route.ts')
assert.match(magic, /Dein Zugang zu Message Future Me/, 'login email should use a professional branded subject')
assert.match(magic, /max-width:560px/, 'login email should use a polished email width')
assert.match(magic, /Message Future Me/, 'login email should visibly carry the brand')
assert.match(magic, /box-shadow:0 18px 44px/, 'login email should have the upgraded card treatment')
assert.match(magic, /Noto Naskh Arabic/, 'login email should use Arabic-friendly typography')
assert.doesNotMatch(magic, /Dein Login-Link ist bereit/, 'login email should not use the old rough subject')
assert.doesNotMatch(magic, /\$\{magicLink\}<\/a>/, 'login email HTML should not reveal the raw magic link')
assert.doesNotMatch(magic, /kopiere diesen Link|copy this link|انسخ هذا الرابط/, 'login email should not ask users to copy a raw URL')

const templates = read('src/lib/email-templates.ts')
assert.match(templates, /Dein Brief ist angekommen/, 'arrival email should be branded around the letter moment')
assert.match(templates, /max-width: 560px/, 'capsule emails should use the upgraded responsive width')
assert.match(templates, /border-radius: 24px/, 'capsule emails should use the polished card shell')
assert.match(templates, /Noto Naskh Arabic/, 'capsule emails should use Arabic-friendly typography')
assert.doesNotMatch(templates, /📖 Brief lesen|📖 Read message|📖 اقرأ الرسالة/, 'primary email buttons should not depend on emoji')

const delivery = read('src/lib/email.ts')
assert.match(delivery, /capsuleUrl/, 'delivery email should route readers to the app')
assert.match(delivery, /Der Inhalt bleibt geschützt|The contents stay protected|يبقى المحتوى محفوظاً/, 'delivery email should keep the letter private')
assert.doesNotMatch(delivery, /plainContent/, 'delivery email must not render the full letter body')
assert.doesNotMatch(delivery, /\$\{capsule\.content\}/, 'delivery email must not interpolate the full capsule content')

console.log('email brand static checks passed')
