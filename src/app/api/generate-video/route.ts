import { NextRequest, NextResponse } from 'next/server'
import Replicate from 'replicate'
import { createClient } from '@/lib/supabase/server'
import { createRateLimiter } from '@/lib/rate-limit'

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
})

// Every call costs real credits: throttle a logged-in account, not the IP.
const videoLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 })

const MODEL_MAP: Record<string, string> = {
  'seedance-2.0': 'bytedance/seedance-2.0',
  'veo-3.1-lite': 'google/veo-3.1-lite',
}

export async function POST(request: NextRequest) {
  try {
    // Auth check
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 })
    }
    if (!videoLimiter(user.id).allowed) {
      return NextResponse.json({ error: 'Zu viele Anfragen. Bitte kurz warten.' }, { status: 429 })
    }

    const body = await request.json()
    const {
      prompt,
      model = 'seedance-2.0',
      duration = 5,
      aspect_ratio = '16:9',
    } = body

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'prompt ist erforderlich' }, { status: 400 })
    }

    const modelVersion = MODEL_MAP[model]
    if (!modelVersion) {
      return NextResponse.json(
        { error: `Unbekanntes Modell. Verfügbar: ${Object.keys(MODEL_MAP).join(', ')}` },
        { status: 400 }
      )
    }

    const output = await replicate.run(modelVersion as any, {
      input: {
        prompt,
        duration,
        aspect_ratio,
        ...(body.fps ? { fps: body.fps } : {}),
        ...(body.image ? { image: body.image } : {}),
      },
    })

    const urls = Array.isArray(output) ? output : [output]

    return NextResponse.json({ urls, model })
  } catch (err: any) {
    console.error('Replicate video error:', err)
    return NextResponse.json(
      { error: 'Videogenerierung fehlgeschlagen' },
      { status: 500 }
    )
  }
}
