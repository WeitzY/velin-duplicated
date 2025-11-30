'use client'

import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, AlertTriangle } from 'lucide-react'
import type { Database } from '@/lib/supabase/types'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

interface StaffDeleteDialogProps {
  staff: HotelStaff & { email?: string }
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmDelete: () => Promise<void>
}

export function StaffDeleteDialog({
  staff,
  open,
  onOpenChange,
  onConfirmDelete
}: StaffDeleteDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [emailConfirmation, setEmailConfirmation] = useState('')

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setEmailConfirmation('')
    }
    onOpenChange(newOpen)
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await onConfirmDelete()
      setEmailConfirmation('')
      onOpenChange(false)
    } catch (error) {
      console.error('Delete error:', error)
    } finally {
      setIsDeleting(false)
    }
  }

  const isEmailMatch = emailConfirmation.trim().toLowerCase() === staff.email?.toLowerCase()

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            
            <span className="flex h-6 w-6 items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </span>
            <AlertDialogTitle className="text-xl">
              Remove Staff Member?
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription asChild>
            <div className="space-y-4 pt-2">
              <p className="text-sm text-muted-foreground text-center">
                You are about to permanently remove{' '} 
                <span className="font-semibold text-foreground">{staff.name}</span>
                {' '}
                from this hotel. <span className="font-semibold text-foreground">This action cannot be undone.</span>
              </p>

              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
                <p className="text-sm font-medium text-destructive mb-1">
                  This action will:
                </p>
                <ul className="text-sm text-destructive/90 space-y-1 ml-4 list-disc">
                  <li>Remove their profile from this hotel</li>
                  <li>Revoke their authentication access</li>
                  <li>Permanently delete their account</li>
                </ul>
              </div>

              <div className="space-y-2 pt-2">
                <Label htmlFor="email-confirmation" className="block text-left text-sm text-foreground">
                  Type the user&apos;s email <span className="inline-block font-bold text-foreground">{staff.email}</span> to confirm.</Label>
                <Input
                  id="email-confirmation"
                  type="email"
                  placeholder="Enter email to confirm"
                  value={emailConfirmation}
                  onChange={(e) => setEmailConfirmation(e.target.value)}
                  disabled={isDeleting}
                  autoComplete="off"
                  className="text-foreground"
                />
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isDeleting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting || !isEmailMatch}
            className="w-full sm:w-auto"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Removing...
              </>
            ) : (
              'Remove Staff Member'
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

