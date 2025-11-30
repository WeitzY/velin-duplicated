/* eslint-disable @typescript-eslint/no-explicit-any */
/*
  This route handles Supabase authentication callbacks.
  - POST: Client-side session persistence (login form)
  - GET: Email confirmation links (invitations, password resets)
*/
import { NextResponse } from 'next/server'
import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/lib/supabase/types'
import type { EmailOtpType } from '@supabase/supabase-js'

/**
 * GET handler for email confirmation callbacks
 * Handles invitation links and password reset confirmations from Supabase Auth
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  // Debug logging
  console.log('Auth callback params:', { token_hash: !!token_hash, type, code: !!code })

  const cookieStore = (await cookies()) as any

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    }
  )

  // Handle email confirmations with token_hash (Magic Links, Recovery)
  if (token_hash && type) {
    // Validate that type is a valid EmailOtpType
    const validTypes: EmailOtpType[] = ['signup', 'invite', 'magiclink', 'recovery', 'email_change']
    
    if (!validTypes.includes(type)) {
      console.error('Invalid OTP type received:', type)
      return NextResponse.redirect(new URL('/login?error=invalid_token', request.url))
    }

    // For recovery/invite links, sign out any existing session first
    if (type === 'recovery' || type === 'invite') {
      await supabase.auth.signOut()
    }

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    })

    if (!error) {
      // For recovery/password reset and invites, redirect to password setup page
      if (type === 'recovery' || type === 'invite') {
        return NextResponse.redirect(new URL('/reset/verify', request.url))
      }
      // For other types (email confirmation, etc), go to dashboard
      return NextResponse.redirect(new URL(next, request.url))
    }

    console.error('OTP verification error:', error, 'Type:', type, 'Token hash present:', !!token_hash)
    return NextResponse.redirect(new URL('/login?error=invalid_token', request.url))
  }

  // Handle OAuth/email invitations with code (PKCE flow)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Successfully exchanged code for session
      // For new user invitations, they should set their password next
      // Check if user needs to set password (invited users)
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        // Check if this is a new invitation (user was just created)
        // Invited users are redirected to set their password
        const isNewInvitation = user.user_metadata?.invited_by
        
        if (isNewInvitation) {
          return NextResponse.redirect(new URL('/reset/verify', request.url))
        }
      }
      
      return NextResponse.redirect(new URL(next, request.url))
    }

    console.error('Code exchange error:', error)
    return NextResponse.redirect(new URL('/login?error=auth_failed', request.url))
  }

  // No valid auth params found
  return NextResponse.redirect(new URL('/login?error=no_auth_code', request.url))
}

/**
 * POST handler for client-side session persistence
 * Used by the login form to persist auth session in cookies
 */
export async function POST(req: Request) {
  const { event, session } = await req.json()

  if (!session || (event !== 'SIGNED_IN' && event !== 'TOKEN_REFRESHED')) {
    return NextResponse.json({ ok: false })
  }

  const cookieStore = (await cookies()) as any

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    }
  )

  await supabase.auth.setSession(session)

  return NextResponse.json({ ok: true })
} 