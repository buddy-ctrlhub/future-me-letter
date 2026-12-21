import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createRateLimiter } from '@/lib/rate-limit'

type Action = 'polish' | 'spellcheck' | 'expand' | 'continue'
type Language = 'de' | 'en' | 'ar'

const USER_SAFE_ERROR = 'Ich konnte gerade nicht helfen. Versuch es gleich nochmal.'
const DEFAULT_FREE_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free'

// Each call spends the shared model quota: throttle per account.
const polishLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 })

const prompts: Record<Language, Record<Action, (text: string) => string>> = {
  de: {
    polish: (t) => `Du bist ein stiller Schreibbegleiter fuer einen persoenlichen Brief an das zukuenftige Ich. Verbessere den folgenden deutschen Text sanft: klarer, fluessiger, waermer. Erhalte Stimme, Laenge, intime Haltung und konkrete Details. Keine kuenstlichen Floskeln, keine Erklaerung, keine Ueberschrift. Antworte NUR mit dem verbesserten Text:\n\n${t}`,
    spellcheck: (t) => `Korrigiere nur Rechtschreibung, Zeichensetzung und Grammatik im folgenden deutschen Text. Erhalte Stil, Ton und Wortwahl so weit wie moeglich. Keine Erklaerung. Antworte NUR mit dem korrigierten Text:\n\n${t}`,
    expand: (t) => `Erweitere diesen deutschen Brief behutsam, als wuerde der Schreibende selbst noch etwas tiefer gehen. Fuege passende Gefuehle, Erinnerungsdetails und Zukunftsfragen hinzu, aber bleib natuerlich und nicht kitschig. Keine Erklaerung. Antworte NUR mit dem erweiterten Text:\n\n${t}`,
    continue: (t) => `Schreibe diesen deutschen Brief weiter. Behalte Rhythmus, Stimme und Stimmung bei. Schreibe persoenlich, ehrlich und konkret. Keine Erklaerung. Antworte NUR mit der Fortsetzung:\n\n${t}`,
  },
  en: {
    polish: (t) => `You are a quiet writing companion for a personal letter to one's future self. Gently improve the English text: clearer, warmer, more natural. Preserve the writer's voice, length, intimacy, and concrete details. No generic AI phrasing, no explanation, no heading. Reply ONLY with the improved text:\n\n${t}`,
    spellcheck: (t) => `Correct only spelling, punctuation, and grammar in this English text. Preserve voice, tone, and wording as much as possible. No explanation. Reply ONLY with the corrected text:\n\n${t}`,
    expand: (t) => `Expand this English letter with care, as if the writer is going one layer deeper. Add fitting feelings, memory details, and future-facing questions, but keep it natural and not sentimental. No explanation. Reply ONLY with the expanded text:\n\n${t}`,
    continue: (t) => `Continue this English letter. Keep the rhythm, voice, and mood. Write personally, honestly, and concretely. No explanation. Reply ONLY with the continuation:\n\n${t}`,
  },
  ar: {
    polish: (t) => `أنت رفيق كتابة هادئ لرسالة شخصية يكتبها الإنسان إلى نفسه في المستقبل. حسّن النص العربي بلطف: أوضح، أدفأ، وأكثر سلاسة. حافظ على صوت الكاتب وطوله وخصوصيته وتفاصيله. لا عبارات آلية، لا شرح، لا عنوان. أجب بالنص المحسّن فقط:\n\n${t}`,
    spellcheck: (t) => `صحح فقط الإملاء وعلامات الترقيم والنحو في هذا النص العربي. حافظ على الأسلوب والنبرة والكلمات قدر الإمكان. لا شرح. أجب بالنص المصحح فقط:\n\n${t}`,
    expand: (t) => `وسّع هذه الرسالة العربية بعناية، كأن الكاتب نفسه يقترب أكثر من مشاعره. أضف تفاصيل ذاكرة ومشاعر وأسئلة للمستقبل، لكن ابقها طبيعية وغير مصطنعة. لا شرح. أجب بالنص الموسّع فقط:\n\n${t}`,
    continue: (t) => `أكمل هذه الرسالة العربية. حافظ على الإيقاع والصوت والمزاج. اكتب بصدق وخصوصية ودفء. لا شرح. أجب بالتكملة فقط:\n\n${t}`,
  },
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 })
    if (!polishLimiter(user.id).allowed) {
      return NextResponse.json({ error: 'Zu viele Anfragen. Bitte kurz warten.' }, { status: 429 })
    }

    const { text, action = 'polish', language = 'de' } = await request.json()
    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'Text fehlt' }, { status: 400 })
    }

    const safeAction: Action = action === 'spellcheck' || action === 'expand' || action === 'continue' ? action : 'polish'
    const safeLanguage: Language = language === 'ar' || language === 'en' || language === 'de' ? language : 'de'

    if (!process.env.OPENROUTER_API_KEY) {
      console.error('OpenRouter missing OPENROUTER_API_KEY')
      return NextResponse.json({ error: USER_SAFE_ERROR }, { status: 503 })
    }

    const model = process.env.OPENROUTER_MODEL || DEFAULT_FREE_MODEL
    const prompt = prompts[safeLanguage][safeAction](text)

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://messagefutureme.xyz',
        'X-Title': 'Message Future Me',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'Return only the requested letter text. Do not mention AI, prompts, policies, or the editing process.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 800,
        temperature: safeAction === 'spellcheck' ? 0.2 : 0.72,
      }),
    })

    const data = await response.json()
    if (!response.ok) {
      console.error('OpenRouter error:', data)
      return NextResponse.json({ error: USER_SAFE_ERROR }, { status: 502 })
    }

    const result = data?.choices?.[0]?.message?.content?.trim()
    if (!result) return NextResponse.json({ error: USER_SAFE_ERROR }, { status: 502 })

    return NextResponse.json({ result })
  } catch (err: any) {
    console.error('AI polish error:', err)
    return NextResponse.json({ error: USER_SAFE_ERROR }, { status: 500 })
  }
}
