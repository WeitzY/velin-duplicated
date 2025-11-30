'use client'

import { useState } from 'react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Pencil } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useRequests } from '@/hooks/useRequests'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { useProfile } from '@/hooks/useProfile'
import { sanitizeTextInput, sanitizeDigits } from '@/lib/utils'
import type { StaffNote } from '@/lib/types/requests'
import { RequestFormFields } from '../forms/request-form-fields'
import { EditScheduleSection } from './edit-schedule-section'
import { EditRequestActions } from './edit-request-actions'
import { FormFooterActions } from '../forms/form-footer-actions'
import {
  convertHotelTimeToUTC,
  convertUTCToHotelInput,
  isLocalInputInPast,
  calculateNextRunUTC
} from '@/lib/utils/timezone'

interface EditRequestModalProps {
  request: StaffNote
  trigger?: React.ReactNode
}

export function EditRequestModal({ request, trigger }: EditRequestModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { hotel } = useHotelManagement()
  const { profile } = useProfile()

  const hotelTimezone: string = hotel?.timezone || 'UTC'

  // Initialize state from request
  const [formData, setFormData] = useState(() => {
    // Determine if scheduled or recurring based on request
    const isScheduled = request.status === 'scheduled'
    const isRecurring = request.status === 'recurring'
    
    let scheduledDateTime = ''
    if (isScheduled && request.scheduled_for) {
        scheduledDateTime = convertUTCToHotelInput(request.scheduled_for, hotelTimezone)
    } else {
        const now = new Date()
        now.setMinutes(0, 0, 0)
        now.setHours(now.getHours() + 1)
        scheduledDateTime = convertUTCToHotelInput(now.toISOString(), hotelTimezone)
    }

    return {
      guestName: request.guest_display_name || '',
      roomNumber: request.room_number || '',
      department: request.department || '',
      description: request.note_content || '',
      isHighPriority: request.priority === 'high',
      // Edit mode specific flags
      isScheduled,
      scheduledDateTime,
      isRecurring,
      recurringFrequency: (request.recurring_frequency as 'daily' | 'weekly' | 'biweekly' | 'monthly') || 'daily',
      recurringDay: request.recurring_day ?? null,
      recurringTime: request.recurring_time ? request.recurring_time.slice(0, 5) : '12:00',
    }
  })

  const { updateRequest } = useRequests()
  
  // Get available departments for this hotel
  const availableDepartments = hotel?.departments && hotel.departments.length > 0
    ? hotel.departments
    : ['front_desk', 'housekeeping', 'maintenance']
  
  const schema = z.object({
    guestName: z.string().max(100).optional(),
    roomNumber: z.string().regex(/^\d{1,4}$/, 'Room number must be 1-4 digits'),
    department: z.enum(availableDepartments as [string, ...string[]], 'Please select a department'),
    description: z.string().min(2, 'Description must be at least 2 characters').max(1000),
  })

  const handleSubmit = async () => {
    // Sanitize before validation and submission
    const sanitizedGuestName = sanitizeTextInput(formData.guestName, { maxLength: 100 })
    const sanitized = {
      guestName: sanitizedGuestName ? sanitizedGuestName : undefined,
      roomNumber: sanitizeDigits(formData.roomNumber, 4),
      department: formData.department,
      description: sanitizeTextInput(formData.description, { allowNewlines: true, maxLength: 1000 })
    }
    try {
      schema.parse(sanitized)
    } catch (e) {
      if (e instanceof z.ZodError) {
        const issue = e.issues?.[0]
        alert((issue && issue.message) || 'Invalid input')
      }
      return
    }

    // Validate recurring task settings if recurring
    if (formData.isRecurring) {
        if ((formData.recurringFrequency === 'weekly' || formData.recurringFrequency === 'biweekly' || formData.recurringFrequency === 'monthly') && formData.recurringDay === null) {
            alert('Please select a day for the recurring task')
            return
        }
    }

    // Prepare scheduling data if scheduled
    let scheduledForUTC: string | null = null
    if (formData.isScheduled && formData.scheduledDateTime) {
      if (isLocalInputInPast(formData.scheduledDateTime, hotelTimezone)) {
        alert('Scheduled time cannot be in the past')
        return
      }
      try {
        scheduledForUTC = convertHotelTimeToUTC(formData.scheduledDateTime, hotelTimezone)
      } catch {
        alert('Invalid scheduled date/time')
        return
      }
    }

    setIsSubmitting(true)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const updates: any = {
        guest_display_name: sanitized.guestName,
        room_number: sanitized.roomNumber,
        department: sanitized.department,
        note_content: sanitized.description,
        priority: formData.isHighPriority ? 'high' : 'normal',
        edited_at: new Date().toISOString(),
        edited_by_staff_id: profile?.id || null,
        edited_by_name: profile?.name || null,
      }

      // Handle Schedule updates
      if (formData.isScheduled) {
          updates.scheduled_for = scheduledForUTC || null
          // Status should remain 'scheduled' if it was scheduled
          // (status is not changed during edit unless explicitly done elsewhere)
      }

      // Handle Recurring updates
      if (formData.isRecurring) {
          const normalizedRecurringTime =
            formData.recurringTime.length === 5
              ? `${formData.recurringTime}:00`
              : formData.recurringTime

          updates.recurring_frequency = formData.recurringFrequency
          updates.recurring_day = formData.recurringDay
          updates.recurring_time = normalizedRecurringTime
          
          // Recalculate next run time in UTC
          const nextRunUTC = calculateNextRunUTC(
            formData.recurringFrequency,
            normalizedRecurringTime,
            formData.recurringDay,
            hotelTimezone
          )
          updates.recurring_next_run = nextRunUTC
      }

      await updateRequest(request.id, updates)
      setIsOpen(false)
    } catch (error) {
      console.error('Error updating request:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    const now = new Date().toISOString()
    await updateRequest(request.id, {
      status: 'cancelled',
      cancelled_on: now,
      cancelled_by_staff_id: profile?.id ?? null,
      cancelled_by_name: profile?.name ?? null,
      // Clear fulfillment info if it was previously completed
      fulfilled_at: null,
      fulfilled_by_staff_id: null,
      fulfilled_by_name: null,
      // Clear reactivation tracking when cancelling
      reactivated_on: null,
      reactivated_by_staff_id: null,
      reactivated_by_name: null,
    })
    setIsOpen(false)
  }

  const handleEscalate = async () => {
    setIsOpen(false)
    // Trigger a refetch of requests
    window.location.reload()
  }

  const defaultTrigger = (
    <Button
      size="sm"
      variant="ghost"
      className="h-8 w-8 p-0 hover:bg-blue-50 dark:hover:bg-blue-950/20"
      title="Edit request"
    >
      <Pencil className="h-4 w-4 text-blue-700 dark:text-[#5B9FED]" />
    </Button>
  )

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px] rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-xl font-semibold">Edit Request</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 py-4">
          <RequestFormFields
            roomNumber={formData.roomNumber}
            guestName={formData.guestName}
            department={formData.department}
            description={formData.description}
            onRoomNumberChange={(value) => setFormData({ ...formData, roomNumber: value })}
            onGuestNameChange={(value) => setFormData({ ...formData, guestName: value })}
            onDepartmentChange={(value) => setFormData({ ...formData, department: value })}
            onDescriptionChange={(value) => setFormData({ ...formData, description: value })}
            availableDepartments={availableDepartments}
            autoFocus
          />

          <EditScheduleSection
            isHighPriority={formData.isHighPriority}
            onHighPriorityChange={(value) => setFormData({ ...formData, isHighPriority: value })}
            isScheduled={formData.isScheduled}
            scheduledDateTime={formData.scheduledDateTime}
            onScheduledDateTimeChange={(value) => setFormData({ ...formData, scheduledDateTime: value })}
            isRecurring={formData.isRecurring}
            recurringFrequency={formData.recurringFrequency}
            recurringDay={formData.recurringDay}
            recurringTime={formData.recurringTime}
            onRecurringFrequencyChange={(value) => setFormData({ ...formData, recurringFrequency: value })}
            onRecurringDayChange={(value) => setFormData({ ...formData, recurringDay: value })}
            onRecurringTimeChange={(value) => setFormData({ ...formData, recurringTime: value })}
            hotelTimezone={hotelTimezone}
          />

          <EditRequestActions
            requestId={request.id}
            isEscalated={request.is_escalated || false}
            status={request.status}
            onDelete={handleDelete}
            onEscalate={handleEscalate}
            disabled={isSubmitting}
          />
          
          <div className="flex justify-end gap-3 pt-4">
            <FormFooterActions
              onCancel={() => setIsOpen(false)}
              onSubmit={handleSubmit}
              submitLabel="Save Changes"
              isSubmitting={isSubmitting}
              isDisabled={
                !formData.roomNumber ||
                !formData.department ||
                formData.description.trim().length < 2
              }
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
