import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

// For testing: immediately deliver capsules without email
// GET /api/trigger-delivery?capsule_id=xxx
// Only available in development or with auth

export async function GET(request: NextRequest) {
  // Only allow in dev mode or with auth
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Nur im Entwicklungsmodus verfügbar' }, { status: 403 })
  }
  const capsuleId = request.nextUrl.searchParams.get('capsule_id')
  
  try {
    const supabase = createAdminClient()
    const results: any = { delivered: [], failed: [] }

    let capsules

    if (capsuleId) {
      const { data } = await supabase
        .from('capsules')
        .select('*')
        .eq('id', capsuleId)
      capsules = data ? [data] : []
    } else {
      const { data } = await supabase
        .from('capsules')
        .select('*')
        .eq('status', 'scheduled')
      capsules = data || []
    }

    if (capsules.length === 0) {
      return NextResponse.json({ message: 'No capsules found', results })
    }

    for (const capsule of capsules) {
      const { error } = await supabase
        .from('capsules')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', capsule.id)

      if (error) {
        results.failed.push(capsule.id)
      } else {
        results.delivered.push(capsule.id)
      }
    }

    return NextResponse.json({ message: 'Done', results })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
