import { NextRequest, NextResponse } from 'next/server'
import Replicate from 'replicate'
import { createClient } from '@/lib/supabase/server'
import { createRateLimiter } from '@/lib/rate-limit'

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
})

// Every call costs real credits: throttle a logged-in account, not the IP.
const imageLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 })

const MODEL_MAP: Record<string, string> = {
  'flux-2-pro': 'black-forest-labs/flux-2-pro',
  'flux-2-flex': 'black-forest-labs/flux-2-flex',
  'nano-banana-pro': 'google/nano-banana-pro',
  'nano-banana-2': 'google/nano-banana-2',
  'seedream-5-lite': 'bytedance/seedream-5-lite',
}

export async function POST(request: NextRequest) {
  try {
    // Auth check
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 })
    }
    if (!imageLimiter(user.id).allowed) {
      return NextResponse.json({ error: 'Zu viele Anfragen. Bitte kurz warten.' }, { status: 429 })
    }

    const body = await request.json()
    const { prompt, model = 'nano-banana-pro', aspect_ratio = '16:9', num_outputs = 1 } = body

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
        aspect_ratio,
        num_outputs,
        ...(body.negative_prompt ? { negative_prompt: body.negative_prompt } : {}),
        ...(body.image ? { image: body.image } : {}),
        ...(body.output_format ? { output_format: body.output_format } : {}),
      },
    })

    const urls = Array.isArray(output) ? output : [output]

    return NextResponse.json({ urls, model })
  } catch (err: any) {
    console.error('Replicate image error:', err)
    return NextResponse.json(
      { error: 'Bildgenerierung fehlgeschlagen' },
      { status: 500 }
    )
  }
}
