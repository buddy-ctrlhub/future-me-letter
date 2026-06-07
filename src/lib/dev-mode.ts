import { Capsule } from '@/lib/types'

export const DEV_USER = {
  id: 'dev-user-dflr',
  email: 'demo@messagefuture.me',
}

export function isDevPreviewMode(searchParams?: URLSearchParams | null) {
  if (process.env.NODE_ENV === 'production') return false
  if (typeof window === 'undefined') return false

  const params = searchParams ?? new URLSearchParams(window.location.search)
  return params.get('test') === '1' || document.cookie.includes('test-mode=true')
}

export function withDevQuery(path: string) {
  if (process.env.NODE_ENV === 'production') return path
  if (typeof window === 'undefined') return path
  return isDevPreviewMode() ? `${path}${path.includes('?') ? '&' : '?'}test=1` : path
}

function isoFromNow(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(9, 0, 0, 0)
  return date.toISOString()
}

function isoAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(9, 0, 0, 0)
  return date.toISOString()
}

type DemoLocale = 'de' | 'en' | 'ar'

const demoText: Record<DemoLocale, {
  scheduledTitle: string
  scheduledContent: string
  draftTitle: string
  draftContent: string
  deliveredTitle: string
  deliveredContent: string
}> = {
  de: {
    scheduledTitle: 'Für den Tag, an dem ich fast vergessen habe, warum',
    scheduledContent: 'Ich hoffe, du erinnerst dich daran, dass du nicht angefangen hast, weil es leicht war. Du hast angefangen, weil da etwas in dir war, das größer war als die Angst.',
    draftTitle: 'Noch roh, aber echt',
    draftContent: 'Heute war chaotisch, aber ich glaube, genau daraus wird später etwas werden.',
    deliveredTitle: 'Eine Nachricht von letzter Woche',
    deliveredContent: 'Falls du das liest: Du hast es bis hierhin geschafft. Das ist nicht nichts.',
  },
  en: {
    scheduledTitle: 'For the day I almost forgot why',
    scheduledContent: 'I hope you remember that you did not begin because it was easy. You began because something in you was bigger than the fear.',
    draftTitle: 'Still raw, but real',
    draftContent: 'Today was chaotic, but I think this is exactly what something later will grow from.',
    deliveredTitle: 'A message from last week',
    deliveredContent: 'If you are reading this: you made it this far. That is not nothing.',
  },
  ar: {
    scheduledTitle: 'لليوم الذي كدت أنسى فيه لماذا بدأت',
    scheduledContent: 'أتمنى أن تتذكر أنك لم تبدأ لأن الأمر كان سهلاً. بدأت لأن شيئاً داخلك كان أكبر من الخوف.',
    draftTitle: 'ما زالت خامة، لكنها حقيقية',
    draftContent: 'كان اليوم فوضوياً، لكنني أظن أن شيئاً جيداً سيخرج من هذا لاحقاً.',
    deliveredTitle: 'رسالة من الأسبوع الماضي',
    deliveredContent: 'إذا كنت تقرأ هذا: لقد وصلت إلى هنا. وهذا ليس شيئاً قليلاً.',
  },
}

export function createDemoCapsules(locale: DemoLocale = 'de'): Capsule[] {
  const now = new Date().toISOString()
  const copy = demoText[locale]

  return [
    {
      id: 'demo-scheduled-01',
      user_id: DEV_USER.id,
      title: copy.scheduledTitle,
      content: copy.scheduledContent,
      status: 'scheduled',
      delivery_date: isoFromNow(30),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      is_public: false,
      share_token: null,
      created_at: isoAgo(3),
      updated_at: now,
      scheduled_at: isoAgo(3),
      sent_at: null,
      lock_edit_at: isoFromNow(7),
      lock_delete_at: isoFromNow(14),
      lock_preview_at: isoFromNow(30),
      images: null,
      audio_urls: null,
      has_audio: false,
    },
    {
      id: 'demo-draft-01',
      user_id: DEV_USER.id,
      title: copy.draftTitle,
      content: copy.draftContent,
      status: 'draft',
      delivery_date: isoFromNow(7),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      is_public: false,
      share_token: null,
      created_at: isoAgo(1),
      updated_at: now,
      scheduled_at: isoAgo(1),
      sent_at: null,
      lock_edit_at: isoFromNow(7),
      lock_delete_at: isoFromNow(14),
      lock_preview_at: isoFromNow(180),
      images: null,
      audio_urls: null,
      has_audio: false,
    },
    {
      id: 'demo-delivered-01',
      user_id: DEV_USER.id,
      title: copy.deliveredTitle,
      content: copy.deliveredContent,
      status: 'delivered',
      delivery_date: isoAgo(1),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      is_public: false,
      share_token: null,
      created_at: isoAgo(8),
      updated_at: now,
      scheduled_at: isoAgo(8),
      sent_at: isoAgo(1),
      lock_edit_at: isoAgo(7),
      lock_delete_at: isoAgo(1),
      lock_preview_at: isoAgo(1),
      images: null,
      audio_urls: null,
      has_audio: false,
    },
  ]
}
