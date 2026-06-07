const germanMonths = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const germanMonthsShort = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']
const englishMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const englishMonthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type AppLocale = 'de' | 'en' | 'ar'

export function formatDate(date: string | Date, locale: AppLocale = 'de'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  if (locale === 'ar') {
    return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', year: 'numeric' }).format(dateObj)
  }
  const day = dateObj.getDate()
  const month = locale === 'de' ? germanMonths[dateObj.getMonth()] : englishMonths[dateObj.getMonth()]
  const year = dateObj.getFullYear()
  return `${day}. ${month} ${year}`
}

export function formatDateTime(date: string | Date, locale: AppLocale = 'de'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  if (locale === 'ar') {
    return new Intl.DateTimeFormat('ar', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dateObj)
  }
  const day = dateObj.getDate()
  const month = locale === 'de' ? germanMonths[dateObj.getMonth()] : englishMonths[dateObj.getMonth()]
  const year = dateObj.getFullYear()
  const hours = dateObj.getHours().toString().padStart(2, '0')
  const minutes = dateObj.getMinutes().toString().padStart(2, '0')
  const timeLabel = locale === 'de' ? 'Uhr' : ''
  return `${day}. ${month} ${year}, ${hours}:${minutes}${timeLabel ? ' ' + timeLabel : ''}`
}

function getDaysBetween(start: Date, end: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000
  return Math.round((end.getTime() - start.getTime()) / msPerDay)
}

export function getCountdownText(date: string | Date, locale: AppLocale = 'de'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const days = getDaysBetween(new Date(), dateObj)
  
  if (locale === 'ar') {
    if (days < 0) return 'وصلت'
    if (days === 0) return 'اليوم!'
    if (days === 1) return 'غداً'
    if (days < 7) return `بعد ${days} أيام`
    if (days < 30) return `بعد ${Math.floor(days / 7)} أسابيع`
    if (days < 365) return `بعد ${Math.floor(days / 30)} أشهر`
    return `بعد ${Math.floor(days / 365)} سنوات`
  }

  if (days < 0) return locale === 'de' ? 'Angekommen' : 'Arrived'
  if (days === 0) return locale === 'de' ? 'Heute!' : 'Today!'
  if (days === 1) return locale === 'de' ? 'Morgen' : 'Tomorrow'
  if (days < 7) return locale === 'de' ? `In ${days} Tagen` : `In ${days} days`
  if (days < 30) {
    const weeks = Math.floor(days / 7)
    return locale === 'de' ? `In ${weeks} Wochen` : `In ${weeks} weeks`
  }
  if (days < 365) {
    const months = Math.floor(days / 30)
    return locale === 'de' ? `In ${months} Monaten` : `In ${months} months`
  }
  const years = Math.floor(days / 365)
  return locale === 'de' ? `In ${years} Jahren` : `In ${years} years`
}

export function isCapsuleLocked(lockDate: string): boolean {
  return new Date(lockDate) < new Date()
}

export function generateShareToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let token = ''
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return token
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').substring(0, 150)
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}
