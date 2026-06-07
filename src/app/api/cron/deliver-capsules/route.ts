import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendCapsuleEmail } from '@/lib/email'

// Auto-deliver capsules where delivery_date has passed
// Called by Vercel Cron every hour

export async function GET(request: NextRequest) {
  try {
    // CRON_SECRET check
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createAdminClient()
    const results: any = { delivered: [], failed: [], skipped: 0 }

    // Find scheduled capsules where delivery_date is in the past
    const { data: capsules, error } = await supabase
      .from('capsules')
      .select('id, user_id, title, content, status, delivery_date, created_at')
      .eq('status', 'scheduled')
      .lte('delivery_date', new Date().toISOString())

    if (error) throw error

    if (!capsules || capsules.length === 0) {
      return NextResponse.json({ 
        message: 'No capsules to deliver',
        results 
      })
    }

    for (const capsule of capsules) {
      try {
        // Get user email
        const { data: profile } = await supabase
          .from('profiles')
          .select('email, preferred_language')
          .eq('id', capsule.user_id)
          .single()

        if (!profile?.email) {
          results.failed.push({ id: capsule.id, error: 'No email found' })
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
          recipientEmail: profile.email,
          language: profile.preferred_language === 'ar' ? 'ar' : profile.preferred_language === 'en' ? 'en' : 'de',
        })

        if (!emailResult.success) {
          throw new Error(emailResult.error || 'Email delivery failed')
        }

        const { error: updateError } = await supabase
          .from('capsules')
          .update({ 
            status: 'delivered', 
            sent_at: new Date().toISOString() 
          })
          .eq('id', capsule.id)

        if (updateError) throw updateError

        results.delivered.push(capsule.id)
        console.log(`Capsule ${capsule.id} delivered to ${profile.email}`)
      } catch (err: any) {
        results.failed.push({ id: capsule.id, error: err.message })
      }
    }

    return NextResponse.json({ 
      message: 'Delivery check complete', 
      results,
      summary: `${results.delivered.length} capsules delivered, ${results.failed.length} failed`
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  return GET(request)
}
