'use client'

import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import type { Database } from '@/lib/supabase/types'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

interface StaffPasswordResetDialogProps {
  staff: HotelStaff & { email?: string }
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function StaffPasswordResetDialog({ 
  staff, 
  open, 
  onOpenChange 
}: StaffPasswordResetDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  const handlePasswordReset = async () => {
    if (!staff.email) {
      toast.error('No email available', {
        description: 'This staff member does not have an email address on file.',
      })
      onOpenChange(false)
      return
    }

    setIsLoading(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(staff.email, {
        redirectTo: `${window.location.origin}/auth/callback`,
      })

      if (error) {
        // Check if it's a rate limit error
        if (error.message.toLowerCase().includes('rate limit')) {
          toast.error('Too many requests', {
            description: 'Please wait a moment before requesting another password reset.',
          })
        } else {
          toast.error('Failed to send reset email', {
            description: 'Please try again later.',
          })
        }
      } else {
        toast.success('Password reset email sent', {
          description: `A password reset link has been sent to ${staff.email}`,
        })
        onOpenChange(false)
      }
    } catch (error) {
      console.error('Password reset error:', error)
      toast.error('An unexpected error occurred', {
        description: 'Please try again later.',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset Password for {staff.name}?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <div>
                This will send a password reset email to <span className="font-medium text-foreground">{staff.email}</span>.
              </div>
              <div>
                The reset link will be valid for 60 minutes. The staff member will need to create a new password.
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              handlePasswordReset()
            }}
            disabled={isLoading}
            className="bg-[#3b82f6] hover:bg-[#2563eb]"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              'Send Reset Email'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

