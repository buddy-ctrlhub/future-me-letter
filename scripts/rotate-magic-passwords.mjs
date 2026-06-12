// One-time security rotation for magic-link accounts.
//
// Background: deriveMagicPassword used to be base64('mfm_' + email) — computable
// by anyone from the email address alone. Every account created via magic link
// therefore has a guessable password until it is rotated.
//
// This script finds accounts whose password still matches the OLD derivation
// (by attempting a sign-in) and rotates them to the NEW secret-based derivation.
// Accounts with user-chosen passwords are left untouched (the old-password
// sign-in simply fails for them).
//
// Usage:
//   node scripts/rotate-magic-passwords.mjs --dry-run   # report only
//   node scripts/rotate-magic-passwords.mjs             # rotate
//
// Requires .env.local with NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
// SUPABASE_SERVICE_ROLE_KEY and CRON_SECRET (or MAGIC_LINK_SECRET).

import { createClient } from '@supabase/supabase-js'
import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'

const dryRun = process.argv.includes('--dry-run')

// Minimal .env.local loader (no extra deps)
try {
  const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '')
  }
} catch { /* rely on process env */ }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const secret = process.env.MAGIC_LINK_SECRET || process.env.CRON_SECRET

if (!url || !anonKey || !serviceKey || !secret) {
  console.error('Missing env: need NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY and MAGIC_LINK_SECRET/CRON_SECRET')
  process.exit(1)
}

function oldDerivedPassword(email) {
  const hash = Buffer.from(`mfm_${email}`, 'utf8')
    .toString('base64url')
    .substring(0, 16)
    .replace(/[^a-zA-Z0-9]/g, 'x')
  return `${hash}Aa1!`
}

function newDerivedPassword(email) {
  const hash = createHmac('sha256', secret)
    .update(`mfm-password:${email.toLowerCase()}`)
    .digest('base64url')
    .replace(/[^a-zA-Z0-9]/g, 'x')
    .substring(0, 24)
  return `${hash}Aa1!`
}

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

let page = 1
let checked = 0
let vulnerable = 0
let rotated = 0
const failures = []

for (;;) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 })
  if (error) {
    console.error('listUsers failed:', error.message)
    process.exit(1)
  }
  const users = data?.users ?? []
  if (users.length === 0) break

  for (const user of users) {
    if (!user.email) continue
    checked++

    // Fresh client per attempt so sessions don't leak between users.
    const probe = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
    const { data: signIn } = await probe.auth.signInWithPassword({
      email: user.email,
      password: oldDerivedPassword(user.email),
    })

    if (!signIn?.session) continue

    vulnerable++
    console.log(`${dryRun ? '[dry-run] would rotate' : 'rotating'}: ${user.email}`)

    if (!dryRun) {
      const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
        password: newDerivedPassword(user.email),
      })
      if (updateError) {
        failures.push({ email: user.email, error: updateError.message })
      } else {
        rotated++
      }
    }
  }

  if (users.length < 100) break
  page++
}

console.log(`\nDone. Checked ${checked} users, found ${vulnerable} with the old derivable password, rotated ${rotated}.`)
if (failures.length) {
  console.log('Failures:')
  for (const f of failures) console.log(`  ${f.email}: ${f.error}`)
  process.exit(1)
}
