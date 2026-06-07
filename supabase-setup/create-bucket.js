// Run once with credentials in the environment:
// NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node supabase-setup/create-bucket.js

const https = require('https')

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const BUCKET = 'capsule-media'

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.')
  process.exit(1)
}

function requestJson(path, method, body) {
  const payload = body ? JSON.stringify(body) : null

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: SUPABASE_URL.replace('https://', ''),
      path,
      method,
      headers: {
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        apikey: SERVICE_ROLE_KEY,
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    }, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        const parsed = data ? JSON.parse(data) : null
        resolve({ status: res.statusCode, data: parsed })
      })
    })

    req.on('error', reject)
    if (payload) req.write(payload)
    req.end()
  })
}

async function main() {
  const existing = await requestJson('/storage/v1/bucket', 'GET')
  const buckets = Array.isArray(existing.data) ? existing.data : []
  if (buckets.some(bucket => bucket.id === BUCKET || bucket.name === BUCKET)) {
    console.log(`${BUCKET} bucket already exists.`)
    return
  }

  const created = await requestJson('/storage/v1/bucket', 'POST', {
    id: BUCKET,
    name: BUCKET,
    public: false,
    file_size_limit: 10485760,
    allowed_mime_types: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'audio/webm'],
  })

  if (created.status >= 200 && created.status < 300) {
    console.log(`${BUCKET} bucket created.`)
    return
  }

  console.error(`Failed to create ${BUCKET}:`, created.data)
  process.exit(1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
