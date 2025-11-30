import { NextResponse } from 'next/server'
import { createClient as createServerClient, createServiceRoleClient } from '@/lib/supabase/server'
import { sanitizeEmail, sanitizeTextInput } from '@/lib/utils'
import { checkRateLimit, getClientIp, rateLimiters } from '@/lib/utils/rate-limit'

// Type for invitation data
interface CreateInvitationData {
  email: string
  name: string
  role: 'owner' | 'admin' | 'staff'
  department: string[]
}

export async function POST(request: Request) {
  try {
    // Rate limiting - prevent abuse of invitation system
    const clientIp = getClientIp(request)
    const rateLimit = checkRateLimit(clientIp, rateLimiters.sensitive)
    
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { 
          status: 429,
          headers: {
            'Retry-After': Math.ceil((rateLimit.resetAt - Date.now()) / 1000).toString(),
            'X-RateLimit-Remaining': '0',
          }
        }
      )
    }

    // Parse request body
    const body = await request.json() as CreateInvitationData
    const { email, name, role, department } = body

    // Validate inputs
    if (!email || !name || !role || !department || department.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Sanitize inputs
    const sanitizedEmail = sanitizeEmail(email)
    const sanitizedName = sanitizeTextInput(name, { maxLength: 100, trimEdges: true })

    if (!sanitizedEmail.includes('@')) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      )
    }

    if (!['owner', 'admin', 'staff'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role' },
        { status: 400 }
      )
    }

    // Get authenticated user
    const supabase = await createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    // Get current staff profile and verify admin/owner role
    const { data: staffProfile, error: profileError } = await supabase
      .from('hotel_staff')
      .select('id, hotel_id, name, role')
      .eq('user_id', user.id)
      .single()

    if (profileError || !staffProfile) {
      return NextResponse.json(
        { error: 'Staff profile not found' },
        { status: 403 }
      )
    }

    if (!['admin', 'owner'].includes(staffProfile.role)) {
      return NextResponse.json(
        { error: 'Only admins and owners can send invitations' },
        { status: 403 }
      )
    }

    // Get hotel details
    const { data: hotel, error: hotelError } = await supabase
      .from('hotels')
      .select('id, name')
      .eq('id', staffProfile.hotel_id)
      .single()

    if (hotelError || !hotel) {
      return NextResponse.json(
        { error: 'Hotel not found' },
        { status: 404 }
      )
    }

    // Check if email is already in use in this hotel
    const { data: existingStaff } = await supabase
      .from('hotel_staff')
      .select('id')
      .eq('hotel_id', staffProfile.hotel_id)
      .eq('email', sanitizedEmail)
      .single()

    if (existingStaff) {
      return NextResponse.json(
        { 
          error: 'This email is already registered at your hotel',
          suggestion: 'If the user needs a new password, use the password reset feature instead.'
        },
        { status: 409 }
      )
    }

    // Check if user already exists in auth system
    const { data: existingAuthUser } = await supabase.auth.admin.listUsers()
    const userExists = existingAuthUser?.users?.some(u => u.email === sanitizedEmail)

    if (userExists) {
      return NextResponse.json(
        { 
          error: 'This email is already registered in the system',
          suggestion: 'If the user needs access, try resetting their password instead.'
        },
        { status: 409 }
      )
    }

    // Use Supabase's service role to create user and send invite email
    const adminClient = createServiceRoleClient()

    // Invite user via Supabase Auth - this will send the email using your configured SMTP
    const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL || request.headers.get('origin') || 'http://localhost:3000'}/auth/callback`
    
    const { data: authUser, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
      sanitizedEmail,
      {
        redirectTo,
        data: {
          hotel_id: staffProfile.hotel_id,
          name: sanitizedName,
          role,
          department: department,
          invited_by: staffProfile.name
        }
      }
    )

    if (inviteError || !authUser?.user) {
      console.error('Error inviting user:', inviteError)
      
      // Return the actual error from Supabase
      // The built-in email service should work fine, so we don't need to check for SMTP specifically
      const errorMessage = inviteError?.message || 'Failed to send invitation email'
      const errorDetails = inviteError
        ? {
            name: inviteError.name,
            status: inviteError.status,
            code: inviteError.code,
          }
        : undefined
      
      return NextResponse.json(
        { 
          error: errorMessage,
          details: errorDetails
        },
        { status: 500 }
      )
    }

    // Create hotel_staff record with pending status
    const { data: staffRecord, error: staffError } = await supabase
      .from('hotel_staff')
      .insert({
        user_id: authUser.user.id,
        hotel_id: staffProfile.hotel_id,
        email: sanitizedEmail,
        name: sanitizedName,
        role,
        department,
        // Add a flag or use a separate status column if you want to track invitation acceptance
      })
      .select()
      .single()

    if (staffError) {
      console.error('Error creating staff record:', staffError)
      // Cleanup: try to delete the auth user
      await adminClient.auth.admin.deleteUser(authUser.user.id)
      
      return NextResponse.json(
        { error: 'Failed to create staff record' },
        { status: 500 }
      )
    }

    // Return success
    return NextResponse.json({
      success: true,
      message: 'Invitation sent successfully',
      staff: {
        id: staffRecord.id,
        email: sanitizedEmail,
        name: sanitizedName,
        role,
        department,
      }
    })

  } catch (error) {
    console.error('Error in invite route:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

