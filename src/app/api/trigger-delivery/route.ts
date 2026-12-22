import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isAuthorizedCronRequest } from '@/lib/cron-auth'
import { sendCapsuleDeliveredEmail } from '@/lib/email-templates'

// Admin/debug endpoint: trigger delivery for a specific capsule (or all pending).
// GET /api/trigger-delivery?capsule_id=xxx
// Requires the same bearer secret as the cron — without it anyone could
// force-deliver other people's capsules ahead of their date.

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request.headers.get('authorization'), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const capsuleId = request.nextUrl.searchParams.get('capsule_id')

  try {
    const supabase = createAdminClient()
    const results: any = { delivered: [], failed: [], errors: [] }

    let capsules: any[] = []

    if (capsuleId) {
      const { data } = await supabase
        .from('capsules')
        .select('*, profiles!inner(email, preferred_language)')
        .eq('id', capsuleId)
      capsules = data || []
    } else {
      const { data } = await supabase
        .from('capsules')
        .select('*, profiles!inner(email, preferred_language)')
        .eq('status', 'scheduled')
        .lte('delivery_date', new Date().toISOString())
      capsules = data || []
    }

    if (capsules.length === 0) {
      return NextResponse.json({ message: 'No capsules found', results })
    }

    for (const capsule of capsules) {
      try {
        const email = capsule.profiles?.email
        if (!email) {
          results.skipped = (results.skipped || 0) + 1
          continue
        }

        // Claim before sending (compare-and-set on sent_at), exactly like the
        // cron: a parallel call or the cron itself must never mail twice.
        const { data: claimed, error: claimError } = await supabase
          .from('capsules')
          .update({ sent_at: new Date().toISOString() })
          .eq('id', capsule.id)
          .is('sent_at', null)
          .select('id')
          .maybeSingle()

        if (claimError) throw claimError
        if (!claimed) {
          results.skipped = (results.skipped || 0) + 1
          continue
        }

        const language = capsule.profiles?.preferred_language === 'ar' ? 'ar' : capsule.profiles?.preferred_language === 'en' ? 'en' : 'de'

        // Send email
        const emailResult = await sendCapsuleDeliveredEmail(
          email,
          capsule.title || 'Deine Nachricht',
          capsule.id,
          new Date(capsule.created_at).toLocaleDateString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'de-DE'),
          language
        )

        if (!emailResult.success) {
          // Nothing was sent: release the claim so a later run can retry.
          await supabase.from('capsules').update({ sent_at: null }).eq('id', capsule.id)
          results.failed.push({ id: capsule.id, error: emailResult.error })
          continue
        }

        // Update status
        const { error } = await supabase
          .from('capsules')
          .update({ status: 'delivered' })
          .eq('id', capsule.id)

        if (error) {
          results.failed.push({ id: capsule.id, error: error.message })
        } else {
          results.delivered.push(capsule.id)
        }
      } catch (err: any) {
        results.failed.push({ id: capsule.id, error: err.message })
      }
    }

    return NextResponse.json({ message: 'Done', results })
  } catch (error: any) {
    console.error('Trigger delivery failed:', error)
    return NextResponse.json({ error: 'Delivery trigger failed' }, { status: 500 })
  }
}
