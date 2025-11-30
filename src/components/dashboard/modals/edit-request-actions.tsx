'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Loader2, Trash2, ArrowUpCircle } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

interface EditRequestActionsProps {
  requestId: string
  isEscalated: boolean
  status: string
  onDelete: () => Promise<void>
  onEscalate: () => Promise<void>
  disabled?: boolean
}

export function EditRequestActions({
  requestId,
  isEscalated,
  status,
  onDelete,
  onEscalate,
  disabled = false,
}: EditRequestActionsProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [isEscalating, setIsEscalating] = useState(false)
  const [showEscalateConfirm, setShowEscalateConfirm] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await onDelete()
    } catch (error) {
      console.error('Error deleting request:', error)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleEscalate = async () => {
    setIsEscalating(true)
    try {
      const response = await fetch('/api/requests/escalate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: requestId }),
      })

      if (!response.ok) {
        throw new Error('Failed to escalate task')
      }

      toast.success('Task escalated to Head of Department')
      setShowEscalateConfirm(false)
      await onEscalate()
    } catch (error) {
      console.error('Error escalating request:', error)
      toast.error('Failed to escalate task')
    } finally {
      setIsEscalating(false)
    }
  }

  return (
    <>
      {/* Escalate Button (only for pending, non-escalated tasks) */}
      {!isEscalated && status === 'pending' && (
        <div className="pt-2 pb-2 flex items-center justify-center w-full">
          <Button
            variant="outline"
            onClick={() => setShowEscalateConfirm(true)}
            disabled={isEscalating || disabled}
            className="w-full h-10 rounded-lg border-orange-500 text-orange-700 hover:bg-orange-50 dark:text-orange-500 dark:hover:bg-orange-950/20 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
            title="Escalate task"
          >
            <ArrowUpCircle className="h-4 w-4 mr-2" />
            Escalate Task
          </Button>
        </div>
      )}

      {/* Delete Button */}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="destructive"
            className="h-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            disabled={disabled}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Request</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this request?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-lg">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="h-10 rounded-lg bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {isDeleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Delete Request
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Escalate Confirmation Dialog */}
      <AlertDialog open={showEscalateConfirm} onOpenChange={setShowEscalateConfirm}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Escalate task?</AlertDialogTitle>
            <AlertDialogDescription>
              This will notify the Head of Department and mark the task as high priority. Are you sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-lg">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEscalate}
              disabled={isEscalating}
              className="h-10 rounded-lg bg-orange-600 hover:bg-orange-700 focus:ring-orange-600"
            >
              {isEscalating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Yes, Escalate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

