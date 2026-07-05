import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendCapsuleEmail } from '@/lib/email'
import { sendCapsuleReminderEmail } from '@/lib/email-templates'

// Hourly cron (see vercel.json): delivers due capsules and sends
// 7-day / 1-day reminders for upcoming ones. Failed deliveries are marked
// status='failed' (visible to the user) and retried on every later run.
// Supports ?dry_run=1 to report what would happen without sending anything.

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
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const dryRun = request.nextUrl.searchParams.get('dry_run') === '1'
    const supabase = createAdminClient()
    const results: any = { delivered: [], failed: [], reminders: [], reminderFailed: [], dry_run: dryRun }

    // --- 1) Deliver capsules whose delivery date has passed ---
    const { data: dueCapsules, error } = await supabase
      .from('capsules')
      .select('id, user_id, title, content, status, delivery_date, created_at')
      .in('status', ['scheduled', 'failed'])
      .lte('delivery_date', new Date().toISOString())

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
          throw new Error(emailResult.error || 'Email delivery failed')
        }

        const { error: updateError } = await supabase
          .from('capsules')
          .update({ status: 'delivered', sent_at: new Date().toISOString() })
          .eq('id', capsule.id)

        if (updateError) throw updateError

        results.delivered.push(capsule.id)
        console.log(`Capsule ${capsule.id} delivered to ${recipient.email}`)
      } catch (err: any) {
        results.failed.push({ id: capsule.id, error: err.message })
        // Make the failure visible to the user instead of leaving the capsule
        // silently 'scheduled' forever; later runs pick 'failed' up again.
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
    const sendReminderWindow = async (daysUntil: number) => {
      const start = new Date()
      start.setDate(start.getDate() + daysUntil)
      start.setHours(0, 0, 0, 0)
      const end = new Date(start)
      end.setDate(end.getDate() + 1)

      const { data: upcoming, error: windowError } = await supabase
        .from('capsules')
        .select('id, user_id, title, delivery_date')
        .eq('status', 'scheduled')
        .gte('delivery_date', start.toISOString())
        .lt('delivery_date', end.toISOString())

      if (windowError) {
        results.reminderFailed.push({ window: daysUntil, error: windowError.message })
        return
      }

      for (const capsule of upcoming ?? []) {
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

          const reminderResult = await sendCapsuleReminderEmail(
            recipient.email,
            capsule.title || 'Dein Brief',
            daysUntil,
            daysUntil <= 1,
            recipient.language,
          )

          if (!reminderResult.success) {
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
