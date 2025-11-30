import { NextResponse } from 'next/server'
import { createClient as createServerClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/types'
import { checkRateLimit, getClientIp, rateLimiters } from '@/lib/utils/rate-limit'

/**
 * DELETE endpoint to remove a staff member completely
 * Requires admin/owner role
 * Deletes both from hotel_staff table AND from Supabase Auth
 */
export async function DELETE(request: Request) {
  try {
    // Rate limiting - prevent abuse
    const clientIp = getClientIp(request)
    const rateLimit = checkRateLimit(clientIp, rateLimiters.sensitive)
    
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { 
          status: 429,
          headers: {
            'Retry-After': Math.ceil((rateLimit.resetAt - Date.now()) / 1000).toString(),
          }
        }
      )
    }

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

    // Only admin or owner can delete staff
    if (currentStaff.role !== 'admin' && currentStaff.role !== 'owner') {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    // Get staff member to delete
    const { searchParams } = new URL(request.url)
    const staffId = searchParams.get('id')

    if (!staffId) {
      return NextResponse.json(
        { error: 'Staff ID required' },
        { status: 400 }
      )
    }

    // Validate staffId is a valid UUID format to prevent injection
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(staffId)) {
      return NextResponse.json(
        { error: 'Invalid staff ID format' },
        { status: 400 }
      )
    }

    // Get the staff member's user_id before deletion
    const { data: staffToDelete, error: fetchError } = await supabase
      .from('hotel_staff')
      .select('user_id, hotel_id, role')
      .eq('id', staffId)
      .single()

    if (fetchError || !staffToDelete) {
      return NextResponse.json(
        { error: 'Staff member not found' },
        { status: 404 }
      )
    }

    // Verify same hotel
    if (staffToDelete.hotel_id !== currentStaff.hotel_id) {
      return NextResponse.json(
        { error: 'Cannot delete staff from another hotel' },
        { status: 403 }
      )
    }

    // Prevent deletion of owner
    if (staffToDelete.role === 'owner') {
      return NextResponse.json(
        { error: 'Cannot delete hotel owner' },
        { status: 403 }
      )
    }

    // Step 1: Delete from hotel_staff table
    const { error: deleteStaffError } = await supabase
      .from('hotel_staff')
      .delete()
      .eq('id', staffId)

    if (deleteStaffError) {
      throw deleteStaffError
    }

    // Step 2: Delete from Supabase Auth using service role
    if (staffToDelete.user_id) {
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.error('SUPABASE_SERVICE_ROLE_KEY not configured')
        // Continue anyway - staff profile is already deleted
        return NextResponse.json({ 
          success: true,
          warning: 'Staff profile deleted but auth user could not be removed (missing service key)'
        })
      }

      // Create admin client with service role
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

      // Delete the auth user
      const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(
        staffToDelete.user_id
      )

      if (deleteAuthError) {
        console.error('Error deleting auth user:', deleteAuthError)
        // Staff profile is already deleted, so return success with warning
        return NextResponse.json({ 
          success: true,
          warning: 'Staff profile deleted but auth user could not be removed'
        })
      }
    }

    return NextResponse.json({ 
      success: true,
      message: 'Staff member and their account deleted successfully'
    })
  } catch (error) {
    console.error('Error in DELETE /api/staff/delete:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

