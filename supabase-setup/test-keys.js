// Verifies the configured Supabase project without printing secrets.
// NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... node supabase-setup/test-keys.js

const https = require('https')

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !ANON_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.')
  process.exit(1)
}

function get(path, key) {
  return new Promise((resolve) => {
    const req = https.get(`${SUPABASE_URL}${path}`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    }, (res) => {
      let data = ''
      res.on('data', c => data += c)
      res.on('end', () => resolve({ status: res.statusCode, data }))
    })

    req.on('error', (error) => resolve({ status: 0, data: error.message }))
  })
}

async function main() {
  const capsules = await get('/rest/v1/capsules?select=id,images,audio_urls&limit=1', ANON_KEY)
  console.log(`Anon REST check: ${capsules.status === 200 ? 'ok' : `failed (${capsules.status})`}`)

  if (capsules.status !== 200) {
    console.log(capsules.data.slice(0, 180))
    process.exit(1)
  }

  const buckets = await get('/storage/v1/bucket/capsule-media', ANON_KEY)
  console.log(`Storage bucket visibility check: ${buckets.status === 200 ? 'ok' : `needs admin check (${buckets.status})`}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
