'use client'

import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'

interface FormFooterActionsProps {
  onCancel: () => void
  onSubmit: () => void
  submitLabel?: string
  isSubmitting?: boolean
  isDisabled?: boolean
  cancelDisabled?: boolean
}

export function FormFooterActions({
  onCancel,
  onSubmit,
  submitLabel = 'Submit',
  isSubmitting = false,
  isDisabled = false,
  cancelDisabled = false,
}: FormFooterActionsProps) {
  return (
    <div className="flex justify-end gap-3 pt-4">
      <Button
        variant="outline"
        onClick={onCancel}
        disabled={cancelDisabled}
        className="h-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      >
        Cancel
      </Button>
      <Button
        onClick={onSubmit}
        disabled={isSubmitting || isDisabled}
        className="h-10 rounded-lg bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
        {submitLabel}
      </Button>
    </div>
  )
}

