import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const cronPath = join(root, 'src/app/api/cron/deliver-capsules/route.ts')
const templatesPath = join(root, 'src/lib/email-templates.ts')

assert.equal(existsSync(cronPath), true, 'delivery cron route must exist')
assert.equal(existsSync(templatesPath), true, 'email templates must exist')

const cron = readFileSync(cronPath, 'utf8')
assert.match(cron, /sendCapsuleReminderEmail/, 'cron must send reminder emails')
assert.match(cron, /sendReminderWindow\(7\)/, 'cron must send 7-day reminders')
assert.match(cron, /sendReminderWindow\(1\)/, 'cron must send 1-day reminders')
assert.match(cron, /\.gte\('delivery_date', start\.toISOString\(\)\)/, 'reminders must use a future delivery window start')
assert.match(cron, /\.lt\('delivery_date', end\.toISOString\(\)\)/, 'reminders must use a future delivery window end')
assert.match(cron, /preferred_language/, 'reminders must use the profile language')
assert.match(cron, /dry_run/, 'cron must support a dry-run mode for safe production verification')
assert.match(cron, /getUserById/, 'cron must fall back to Supabase Auth when a profile email is missing')
assert.match(cron, /upsert/, 'cron must repair missing profile emails after Auth fallback')

const templates = readFileSync(templatesPath, 'utf8')
assert.match(templates, /language: 'de' \| 'en' \| 'ar' = 'de'/, 'reminder email must accept a language')
assert.match(templates, /Your login link is ready|Your time capsule has arrived|A small note from your letter/, 'email templates must include English copy')
assert.match(templates, /غداً هو اليوم|تحية صغيرة من رسالتك/, 'reminder email must include Arabic copy')
assert.match(templates, /text,/, 'email helper must send plain-text email bodies when provided')

console.log('reminder cron static checks passed')
