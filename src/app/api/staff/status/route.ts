import { NextResponse } from 'next/server'
import { createClient as createServerClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/types'

/**
 * GET endpoint to check activation status of staff members
 * Returns last_sign_in_at and email_confirmed_at for each user
 */
export async function GET() {
  try {
    // Verify authentication
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get current staff profile to check permissions
    const { data: currentStaff, error: staffError } = await supabase
      .from('hotel_staff')
      .select('role, hotel_id')
      .eq('user_id', user.id)
      .single()

    if (staffError || !currentStaff) {
      return NextResponse.json(
        { error: 'Staff profile not found' },
        { status: 403 }
      )
    }

    // Only admin or owner can check staff status
    if (currentStaff.role !== 'admin' && currentStaff.role !== 'owner') {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    // Get all staff members from this hotel
    const { data: staffMembers, error: fetchError } = await supabase
      .from('hotel_staff')
      .select('user_id')
      .eq('hotel_id', currentStaff.hotel_id)

    if (fetchError) {
      throw fetchError
    }

    if (!staffMembers || staffMembers.length === 0) {
      return NextResponse.json({ statuses: {} })
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('SUPABASE_SERVICE_ROLE_KEY not configured')
      return NextResponse.json({ 
        error: 'Server configuration error',
        statuses: {}
      }, { status: 500 })
    }

    // Create admin client with service role to fetch auth user data
    const supabaseAdmin = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Fetch activation status for each user
    const statuses: Record<string, {
      lastSignIn: string | null
      emailConfirmed: string | null
      isActivated: boolean
    }> = {}

    for (const staff of staffMembers) {
      if (staff.user_id) {
        try {
          const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(staff.user_id)
          
          if (authUser?.user) {
            const lastSignIn = authUser.user.last_sign_in_at
            const emailConfirmed = authUser.user.email_confirmed_at
            
            // User is considered activated if they have signed in at least once
            // AND their email is confirmed
            const isActivated = !!(lastSignIn && emailConfirmed)
            
            statuses[staff.user_id] = {
              lastSignIn: lastSignIn || null,
              emailConfirmed: emailConfirmed || null,
              isActivated
            }
          }
        } catch (error) {
          console.error(`Error fetching status for user ${staff.user_id}:`, error)
          // Don't fail the whole request if one user fails
          statuses[staff.user_id] = {
            lastSignIn: null,
            emailConfirmed: null,
            isActivated: false
          }
        }
      }
    }

    return NextResponse.json({ statuses })
  } catch (error) {
    console.error('Error in GET /api/staff/status:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

