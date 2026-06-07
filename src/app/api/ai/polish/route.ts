import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Action = 'polish' | 'spellcheck' | 'expand' | 'continue'

const prompts: Record<Action, (text: string) => string> = {
  polish: (t) => `Verbessere den folgenden Text auf Deutsch. Mach ihn flüssiger und natürlicher, ohne den Stil zu verlieren. Antworte NUR mit dem verbesserten Text, ohne Erklärung:\n\n${t}`,
  spellcheck: (t) => `Korrigiere nur Rechtschreibfehler und Grammatik im folgenden deutschen Text. Ändere nichts am Stil. Antworte NUR mit dem korrigierten Text:\n\n${t}`,
  expand: (t) => `Der folgende Text ist eine kurze Notiz. Führe den Gedanken weiter aus, mach ihn lebendiger, füge Details und Gefühle hinzu. Bleib auf Deutsch. Antworte NUR mit dem erweiterten Text:\n\n${t}`,
  continue: (t) => `Schreibe den folgenden Text auf Deutsch weiter. Behalte Stil und Stimmung bei. Antworte NUR mit der Fortsetzung:\n\n${t}`,
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 })

    const { text, action = 'polish' } = await request.json()
    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'Text fehlt' }, { status: 400 })
    }

    if (!process.env.REPLICATE_API_TOKEN) {
      // Fallback: simple response for demo
      const fallbacks: Record<string, string> = {
        polish: text.length > 50 ? text + '\n\n(Sauber poliert ✨)' : text,
        spellcheck: text,
        expand: text + '\n\nEs ist dieser eine Moment, in dem die Gedanken einfach fließen. Die Stille um einen herum wird lauter, während die Worte aufs Papier finden. Ich bin gespannt, wer ich dann sein werde, wenn ich das lese.',
        continue: 'Die Zeit wird zeigen, was aus diesen Zeilen wird. Vielleicht sind sie genau das, was ich später brauche.',
      }
      return NextResponse.json({ result: fallbacks[action] || text })
    }

    const actions: Record<string, string> = { polish: 'polish', spellcheck: 'spellcheck', expand: 'expand', continue: 'continue' }
    const systemPrompt = prompts[actions[action] as Action](text)

    const response = await fetch('https://api.replicate.com/v1/models/meta/meta-llama-3-8b-integer/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: {
          prompt: systemPrompt,
          max_tokens: 500,
          temperature: 0.7,
        },
      }),
    })

    const data = await response.json()
    const result = data?.output?.join?.('') || data?.output || text

    return NextResponse.json({ result })
  } catch (err: any) {
    console.error('AI polish error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
