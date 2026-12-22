import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isAuthorizedCronRequest } from '@/lib/cron-auth'
import { sendCapsuleEmail } from '@/lib/email'
import { sendCapsuleReminderEmail } from '@/lib/email-templates'

// Hourly cron (see vercel.json): delivers due capsules and sends
// 7-day / 1-day reminders for upcoming ones. Failed deliveries are marked
// status='failed' (visible to the user) and retried on every later run.
// Supports ?dry_run=1 to report what would happen without sending anything.
//
// Exactly-once delivery: a capsule is CLAIMED with an atomic compare-and-set
// (sent_at = now WHERE sent_at IS NULL) BEFORE the mail is sent. Parallel runs
// or a crash after sending can therefore never mail the same capsule twice.
// The claim is only released when Resend itself rejected the mail, i.e. when
// nothing left the server.

type SupabaseAdmin = ReturnType<typeof createAdminClient>
type MailLanguage = 'de' | 'en' | 'ar'

function toLanguage(value: unknown): MailLanguage {
  return value === 'ar' ? 'ar' : value === 'en' ? 'en' : 'de'
}

// Resolve the user's email from the profile, falling back to Supabase Auth
// (and repairing the profile) when the profile row is missing or incomplete.
async function resolveRecipient(supabase: SupabaseAdmin, userId: string) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('email, preferred_language')
    .eq('id', userId)
    .single()

  if (profile?.email) {
    return { email: profile.email as string, language: toLanguage(profile.preferred_language) }
  }

  const { data: authUser } = await supabase.auth.admin.getUserById(userId)
  const email = authUser?.user?.email
  if (!email) return null

  await supabase
    .from('profiles')
    .upsert({ id: userId, email }, { onConflict: 'id' })

  return { email, language: toLanguage(profile?.preferred_language) }
}

export async function GET(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET
    if (!cronSecret) {
      // Fail closed: an unset secret must never turn "Bearer undefined" into a valid key.
      console.error('CRON_SECRET is not configured; refusing to run the delivery cron')
      return NextResponse.json({ error: 'Cron is not configured' }, { status: 500 })
    }
    if (!isAuthorizedCronRequest(request.headers.get('authorization'), cronSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const dryRun = request.nextUrl.searchParams.get('dry_run') === '1'
    const supabase = createAdminClient()
    const results: any = { delivered: [], failed: [], skipped: [], reminders: [], reminderFailed: [], dry_run: dryRun }

    // --- 1) Deliver capsules whose delivery date has passed ---
    const { data: dueCapsules, error } = await supabase
      .from('capsules')
      .select('id, user_id, title, content, status, delivery_date, created_at')
      .in('status', ['scheduled', 'failed'])
      .lte('delivery_date', new Date().toISOString())
      .is('sent_at', null)

    if (error) throw error

    for (const capsule of dueCapsules ?? []) {
      try {
        const recipient = await resolveRecipient(supabase, capsule.user_id)
        if (!recipient) {
          results.failed.push({ id: capsule.id, error: 'No email found' })
          continue
        }

        if (dryRun) {
          results.delivered.push({ id: capsule.id, to: recipient.email, dry_run: true })
          continue
        }

        // Claim BEFORE sending (compare-and-set on sent_at). Only one runner
        // can win, so the mail below is sent at most once per capsule.
        const { data: claimed, error: claimError } = await supabase
          .from('capsules')
          .update({ sent_at: new Date().toISOString() })
          .eq('id', capsule.id)
          .in('status', ['scheduled', 'failed'])
          .is('sent_at', null)
          .select('id')
          .maybeSingle()

        if (claimError) throw claimError
        if (!claimed) {
          results.skipped.push({ id: capsule.id, reason: 'already claimed by another run' })
          continue
        }

        const emailResult = await sendCapsuleEmail({
          capsule: {
            id: capsule.id,
            title: capsule.title,
            content: capsule.content,
            delivery_date: capsule.delivery_date,
            created_at: capsule.created_at,
          },
          recipientEmail: recipient.email,
          language: recipient.language,
        })

        if (!emailResult.success) {
          // Resend rejected the mail, so nothing was sent: release the claim
          // and mark the failure so a later run retries it.
          await supabase
            .from('capsules')
            .update({ status: 'failed', sent_at: null })
            .eq('id', capsule.id)
          throw new Error(emailResult.error || 'Email delivery failed')
        }

        const { error: updateError } = await supabase
          .from('capsules')
          .update({ status: 'delivered' })
          .eq('id', capsule.id)

        if (updateError) {
          // The mail is out. Keep the claim (sent_at) so no later run can send
          // it again; only the dashboard status stays behind.
          console.error(`Capsule ${capsule.id} was mailed but its status update failed:`, updateError.message)
          results.failed.push({ id: capsule.id, error: 'Mailed, but status update failed' })
          continue
        }

        results.delivered.push(capsule.id)
        console.log(`Capsule ${capsule.id} delivered to ${recipient.email}`)
      } catch (err: any) {
        results.failed.push({ id: capsule.id, error: err.message })
        // Make the failure visible to the user instead of leaving the capsule
        // silently 'scheduled' forever; later runs pick 'failed' up again.
        // sent_at is deliberately NOT cleared here: if the mail might have
        // gone out, a retry would duplicate it.
        if (!dryRun) {
          await supabase
            .from('capsules')
            .update({ status: 'failed' })
            .eq('id', capsule.id)
        }
        console.error(`Capsule ${capsule.id} delivery failed:`, err.message)
      }
    }

    // --- 2) Reminders for capsules arriving soon ---
    // Requires the reminder_*_sent_at columns from
    // supabase/migrations/20261220000000_reminder_idempotency.sql.
    // Calendar day in a given timezone, e.g. "2026-12-22".
    const dayKey = (date: Date, timeZone: string) =>
      new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
    const addDays = (key: string, days: number) => {
      const [y, m, d] = key.split('-').map(Number)
      return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
    }
    const safeZone = (timeZone: string | null | undefined) => {
      try {
        new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'UTC' }).format()
        return timeZone || 'UTC'
      } catch {
        return 'UTC'
      }
    }

    const sendReminderWindow = async (daysUntil: 7 | 1) => {
      const claimColumn = daysUntil === 7 ? 'reminder_7d_sent_at' : 'reminder_1d_sent_at'
      const now = new Date()
      // The reminder day belongs to the capsule's timezone, not the server's:
      // fetch a wider UTC window and match the calendar day per capsule below.
      const start = new Date(now.getTime() + (daysUntil - 1) * 86400000)
      const end = new Date(now.getTime() + (daysUntil + 2) * 86400000)

      const { data: upcoming, error: windowError } = await supabase
        .from('capsules')
        .select('id, user_id, title, delivery_date, timezone')
        .eq('status', 'scheduled')
        .gte('delivery_date', start.toISOString())
        .lt('delivery_date', end.toISOString())
        .is(claimColumn, null)

      if (windowError) {
        results.reminderFailed.push({ window: daysUntil, error: windowError.message })
        return
      }

      for (const capsule of upcoming ?? []) {
        // Only when the delivery day in the capsule's own timezone is exactly N days away.
        const zone = safeZone(capsule.timezone)
        if (dayKey(new Date(capsule.delivery_date), zone) !== addDays(dayKey(now, zone), daysUntil)) continue
        try {
          const recipient = await resolveRecipient(supabase, capsule.user_id)
          if (!recipient) {
            results.reminderFailed.push({ id: capsule.id, error: 'No email found' })
            continue
          }

          if (dryRun) {
            results.reminders.push({ id: capsule.id, to: recipient.email, daysUntil, dry_run: true })
            continue
          }

          // Claim the reminder before sending, same compare-and-set idea as
          // above: a second run that day (or a parallel one) sends nothing.
          const { data: claimed, error: claimError } = await supabase
            .from('capsules')
            .update({ [claimColumn]: new Date().toISOString() })
            .eq('id', capsule.id)
            .eq('status', 'scheduled')
            .is(claimColumn, null)
            .select('id')
            .maybeSingle()

          if (claimError) throw claimError
          if (!claimed) continue

          const reminderResult = await sendCapsuleReminderEmail(
            recipient.email,
            capsule.title || 'Dein Brief',
            daysUntil,
            daysUntil <= 1,
            recipient.language,
          )

          if (!reminderResult.success) {
            // Nothing was sent: release the claim so a later run retries.
            await supabase
              .from('capsules')
              .update({ [claimColumn]: null })
              .eq('id', capsule.id)
            throw new Error(reminderResult.error || 'Reminder failed')
          }

          results.reminders.push({ id: capsule.id, daysUntil })
        } catch (err: any) {
          results.reminderFailed.push({ id: capsule.id, error: err.message })
        }
      }
    }

    await sendReminderWindow(7)
    await sendReminderWindow(1)

    return NextResponse.json({
      message: 'Delivery check complete',
      results,
      summary: `${results.delivered.length} delivered, ${results.failed.length} failed, ${results.reminders.length} reminders`,
    })
  } catch (error: any) {
    console.error('Cron error:', error)
    return NextResponse.json({ error: 'Cron run failed' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  return GET(request)
}
