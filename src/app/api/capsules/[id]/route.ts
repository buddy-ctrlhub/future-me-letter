import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { updateCapsuleSchema } from '@/lib/schemas'

function isSealedEditWindowClosed(capsule: any): boolean {
  if (capsule.status !== 'scheduled') return false
  const sealedAt = new Date(capsule.scheduled_at || capsule.updated_at || capsule.created_at).getTime()
  return !Number.isFinite(sealedAt) || Date.now() - sealedAt > 10 * 60 * 1000
}

// GET /api/capsules/[id] - Get a single capsule
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    // Check if user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    // Get capsule
    const { data: capsule, error: fetchError } = await supabase
      .from('capsules')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError) {
      if (fetchError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Capsule nicht gefunden' },
          { status: 404 }
        )
      }
      throw fetchError
    }

    return NextResponse.json({ capsule })
  } catch (err: any) {
    console.error('Error fetching capsule:', err)
    return NextResponse.json(
      { error: 'Konnte Capsule nicht laden' },
      { status: 500 }
    )
  }
}

// PUT /api/capsules/[id] - Update a capsule
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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
    const result = updateCapsuleSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Ungültige Daten', details: result.error.flatten() },
        { status: 400 }
      )
    }

    // Check if capsule exists and belongs to user
    const { data: existingCapsule, error: fetchError } = await supabase
      .from('capsules')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError) {
      if (fetchError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Capsule nicht gefunden' },
          { status: 404 }
        )
      }
      throw fetchError
    }

    if (existingCapsule.status !== 'draft' && existingCapsule.status !== 'scheduled') {
      return NextResponse.json(
        { error: 'Bearbeiten ist nicht mehr möglich' },
        { status: 403 }
      )
    }

    if (isSealedEditWindowClosed(existingCapsule)) {
      return NextResponse.json(
        { error: 'Das 10-Minuten-Fenster zum Bearbeiten ist abgelaufen' },
        { status: 403 }
      )
    }

    // Update capsule
    const { data: capsule, error: updateError } = await supabase
      .from('capsules')
      .update(result.data)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (updateError) {
      throw updateError
    }

    console.log(`Capsule updated: ${id}`)

    return NextResponse.json({ capsule })
  } catch (err: any) {
    console.error('Error updating capsule:', err)
    return NextResponse.json(
      { error: 'Konnte Capsule nicht aktualisieren' },
      { status: 500 }
    )
  }
}

// DELETE /api/capsules/[id] - Delete a capsule
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    // Check if user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      )
    }

    // Check if capsule exists and belongs to user
    const { data: existingCapsule, error: fetchError } = await supabase
      .from('capsules')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError) {
      if (fetchError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Capsule nicht gefunden' },
          { status: 404 }
        )
      }
      throw fetchError
    }

    // Delete capsule
    const { error: deleteError } = await supabase
      .from('capsules')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (deleteError) {
      throw deleteError
    }

    console.log(`Capsule deleted: ${id}`)

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Error deleting capsule:', err)
    return NextResponse.json(
      { error: 'Konnte Capsule nicht löschen' },
      { status: 500 }
    )
  }
}
