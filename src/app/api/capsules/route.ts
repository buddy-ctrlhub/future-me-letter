import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createCapsuleSchema } from '@/lib/schemas'

// GET /api/capsules - List all capsules for authenticated user
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Check if user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    // Get all capsules for this user
    const { data: capsules, error: fetchError } = await supabase
      .from('capsules')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (fetchError) {
      throw fetchError
    }

    return NextResponse.json({ capsules: capsules || [] })
  } catch (err: any) {
    console.error('Error fetching capsules:', err)
    return NextResponse.json(
      { error: 'Konnte Capsules nicht laden' },
      { status: 500 }
    )
  }
}

// POST /api/capsules - Create a new capsule
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Check if user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const result = createCapsuleSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Ungültige Daten', details: result.error.flatten() },
        { status: 400 }
      )
    }

    const { title, content, delivery_date, timezone } = result.data
    const now = new Date()
    const deliveryDateTime = new Date(delivery_date)

    // Check if delivery date is in the future
    if (deliveryDateTime <= now) {
      return NextResponse.json(
        { error: 'Das Lieferdatum muss in der Zukunft liegen' },
        { status: 400 }
      )
    }

    // Sealed letters stay editable for 10 minutes; deletion stays available.
    const lockEditAt = new Date(now.getTime() + 10 * 60 * 1000)
    // „Faktisch nie": Jahr 9999 statt JS-Maximaldatum (Jahr 275760), das
    // Postgres timestamptz mit "time zone displacement out of range" ablehnt.
    const lockDeleteAt = new Date('9999-12-31T00:00:00.000Z')
    const lockPreviewAt = new Date(deliveryDateTime.getTime() - 24 * 60 * 60 * 1000)

    // Create capsule
    const { data: capsule, error: insertError } = await supabase
      .from('capsules')
      .insert({
        user_id: user.id,
        title: title || null,
        content,
        status: 'scheduled',
        delivery_date,
        timezone,
        scheduled_at: delivery_date,
        lock_edit_at: lockEditAt.toISOString(),
        lock_delete_at: lockDeleteAt.toISOString(),
        lock_preview_at: lockPreviewAt.toISOString(),
      })
      .select()
      .single()

    if (insertError) {
      throw insertError
    }

    console.log(`Capsule created: ${capsule.id} for user ${user.email}`)

    return NextResponse.json({ capsule })
  } catch (err: any) {
    console.error('Error creating capsule:', err)
    return NextResponse.json(
      { error: 'Konnte Capsule nicht erstellen' },
      { status: 500 }
    )
  }
}
