'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { InvalidTokenView } from './invalid-token-view'
import { PasswordResetFormView } from './password-reset-form-view'

type ResetPasswordFormValues = {
  password: string
  confirmPassword: string
}

export function ResetVerifyForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [isValidating, setIsValidating] = useState(true)
  const [hasValidToken, setHasValidToken] = useState(false)
  const [isNewUser, setIsNewUser] = useState(false)
  const [userEmail, setUserEmail] = useState<string>('')
  const router = useRouter()
  const supabase = createClient()

  // Validate token on mount
  useEffect(() => {
    const validateToken = async () => {
      try {
        // Check if user has a valid recovery/invite session
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error || !session?.user) {
          setHasValidToken(false)
          setIsValidating(false)
          return
        }

        const user = session.user
        setUserEmail(user.email || '')

        // Check if this is a new user invitation by looking at user_metadata
        // During invitation, we set 'invited_by' in the metadata
        // This is more reliable than last_sign_in_at which gets set during verifyOtp
        const isInvitedUser = !!user.user_metadata?.invited_by
        setIsNewUser(isInvitedUser)

        // Valid session means valid token
        setHasValidToken(true)
      } catch (error) {
        console.error('Token validation error:', error)
        setHasValidToken(false)
      } finally {
        setIsValidating(false)
      }
    }
    validateToken()
  }, [supabase])

  const handlePasswordReset = async (values: ResetPasswordFormValues) => {
    setIsLoading(true)

    try {
      // Update the user's password and clear invite metadata for new users
      const updateData: { password: string; data?: Record<string, unknown> } = {
        password: values.password,
      }
      
      // For invited users, clear the invited_by flag so they can access the dashboard
      if (isNewUser) {
        updateData.data = {
          invited_by: null,
        }
      }

      const { error: updateError } = await supabase.auth.updateUser(updateData)

      if (updateError) {
        toast.error(isNewUser ? 'Failed to set password' : 'Failed to reset password', {
          description: isNewUser 
            ? 'Please contact your administrator for a new invitation.' 
            : 'Please request a new password reset link.',
        })
        return
      }

      // Sign in with the new password to establish a proper authenticated session
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: values.password,
      })

      if (signInError) {
        console.error('Sign in error after password update:', signInError)
        // Even if sign in fails, password was updated successfully
        toast.success(isNewUser ? 'Password set successfully!' : 'Password reset successful!', {
          description: 'Please sign in with your new password.',
        })
        setTimeout(() => {
          router.push('/login')
        }, 2000)
        return
      }

      // Success - user is now authenticated
      toast.success(isNewUser ? 'Welcome! Password set successfully' : 'Password updated successfully', {
        description: 'Redirecting to dashboard...',
      })

      // Redirect to dashboard
      setTimeout(() => {
        router.push('/dashboard')
      }, 1500)
    } catch (error) {
      console.error('Password reset error:', error)
      toast.error('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  // Loading state while validating token
  if (isValidating) {
    return <LoadingSpinner text="Validating reset link..." />
  }

  // Invalid or expired token
  if (!hasValidToken) {
    return <InvalidTokenView isNewUser={isNewUser} />
  }

  // Password reset form
  return (
    <PasswordResetFormView
      isNewUser={isNewUser}
      isLoading={isLoading}
      onSubmit={handlePasswordReset}
    />
  )
}
