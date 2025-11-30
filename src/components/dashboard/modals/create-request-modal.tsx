'use client'

import { useState, useMemo, useCallback, useEffect } from 'react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useRequests } from '@/hooks/useRequests'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { sanitizeTextInput, sanitizeDigits } from '@/lib/utils'
import { ScheduleSection } from '../forms/schedule-section'
import { RequestFormFields } from '../forms/request-form-fields'
import { FormFooterActions } from '../forms/form-footer-actions'
import {
  convertHotelTimeToUTC,
  convertUTCToHotelInput,
  isLocalInputInPast,
  calculateNextRunUTC
} from '@/lib/utils/timezone'

interface CreateRequestModalProps {
  trigger?: React.ReactNode
}

export function CreateRequestModal({ trigger }: CreateRequestModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { hotel } = useHotelManagement()

  const hotelTimezone = hotel?.timezone || 'UTC'

  const defaultDateTime = useMemo(() => {
    const now = new Date()
    now.setMinutes(0, 0, 0)
    now.setHours(now.getHours() + 1)
    return convertUTCToHotelInput(now.toISOString(), hotelTimezone)
  }, [hotelTimezone])
  
  const getInitialFormState = useCallback(() => ({
    guestName: '',
    roomNumber: '',
    department: '',
    description: '',
    isHighPriority: false,
    // Scheduling fields
    isScheduled: false,
    scheduledDateTime: defaultDateTime,
    // Recurring fields
    isRecurring: false,
    recurringFrequency: 'daily' as 'daily' | 'weekly' | 'biweekly' | 'monthly',
    recurringDay: null as number | null,
    recurringTime: '12:00',
  }), [defaultDateTime])
  
  const [formData, setFormData] = useState(getInitialFormState)
  const [formErrors, setFormErrors] = useState<{ description?: string }>({})

  const { createRequest } = useRequests()

  // Get available departments for this hotel
  const availableDepartments = hotel?.departments && hotel.departments.length > 0
    ? hotel.departments
    : ['front_desk', 'housekeeping', 'maintenance']
  
  // Reset form to initial state
  const resetForm = useCallback(() => {
    setFormData(getInitialFormState())
    setFormErrors({})
  }, [getInitialFormState])

  useEffect(() => {
    if (!isOpen) {
      setFormData(getInitialFormState())
    }
  }, [getInitialFormState, isOpen])
  
  // Handle dialog open/close changes
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    // Reset form when dialog closes
    if (!open) {
      resetForm()
    }
  }
  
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
    let parsed: z.infer<typeof schema>
    try {
      parsed = schema.parse(sanitized)
      setFormErrors({})
    } catch (e) {
      if (e instanceof z.ZodError) {
        const descriptionError = e.issues.find((issue) => issue.path?.[0] === 'description')
        setFormErrors({
          description: descriptionError?.message || 'Description must be at least 2 characters'
        })
      }
      return
    }

    // Validate recurring task
    if (formData.isRecurring) {
      if ((formData.recurringFrequency === 'weekly' || formData.recurringFrequency === 'biweekly' || formData.recurringFrequency === 'monthly') && formData.recurringDay === null) {
        alert('Please select a day for the recurring task')
        return
      }
    }

    // Prepare scheduling data
    let scheduledForUTC: string | undefined
    if (formData.isScheduled && formData.scheduledDateTime) {
      // Check if scheduled time is in the past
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
      if (formData.isRecurring) {
        const normalizedRecurringTime =
          formData.recurringTime.length === 5
            ? `${formData.recurringTime}:00`
            : formData.recurringTime

        // Calculate the next run time in UTC
        const nextRunUTC = calculateNextRunUTC(
          formData.recurringFrequency,
          normalizedRecurringTime,
          formData.recurringDay,
          hotelTimezone
        )

        // Handle recurring task creation
        await createRequest({
          guestName: parsed.guestName ?? null,
          roomNumber: parsed.roomNumber,
          department: parsed.department,
          description: parsed.description,
          priority: formData.isHighPriority ? 'high' : 'normal',
          status: 'recurring', // Mark as recurring
          recurringFrequency: formData.recurringFrequency,
          recurringDay: formData.recurringDay,
          recurringTime: normalizedRecurringTime, // Store as local HH:MM:SS
          recurringNextRun: nextRunUTC, // Calculate next run in UTC
          recurringLastRun: undefined,
        })
        setIsOpen(false)
      } else {
        // Handle regular or scheduled request creation
        await createRequest({
          guestName: parsed.guestName ?? null,
          roomNumber: parsed.roomNumber,
          department: parsed.department,
          description: parsed.description,
          priority: formData.isHighPriority ? 'high' : 'normal',
          // Scheduling data
          isScheduled: formData.isScheduled,
          scheduledFor: scheduledForUTC,
        })
        setIsOpen(false)
      }
    } catch (error) {
      console.error('Error creating request:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const defaultTrigger = (
    <Button className="h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90">
      <Plus className="h-4 w-4 mr-2" />
      New Request
    </Button>
  )

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px] rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-xl font-semibold">Create New Request</DialogTitle>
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
            onDescriptionChange={(value) => {
              setFormData({ ...formData, description: value })
              const trimmedLength = value.trim().length
              setFormErrors((prev) => ({
                ...prev,
                description: trimmedLength <= 1 ? 'Description must be at least 2 characters' : undefined
              }))
            }}
            availableDepartments={availableDepartments}
            descriptionError={formErrors.description}
            autoFocus
          />

          {/* Scheduling & Recurring Section */}
          <ScheduleSection
            isHighPriority={formData.isHighPriority}
            onHighPriorityChange={(isHigh) => setFormData({ ...formData, isHighPriority: isHigh })}
            isScheduled={formData.isScheduled}
            scheduledDateTime={formData.scheduledDateTime}
            hotelTimezone={hotelTimezone}
            onScheduledChange={(isScheduled) => setFormData({ ...formData, isScheduled, isRecurring: isScheduled ? false : formData.isRecurring })}
            onDateTimeChange={(dateTime) => setFormData({ ...formData, scheduledDateTime: dateTime })}
            isRecurring={formData.isRecurring}
            onRecurringChange={(isRecurring) => setFormData({ ...formData, isRecurring, isScheduled: isRecurring ? false : formData.isScheduled })}
            recurringFrequency={formData.recurringFrequency}
            onFrequencyChange={(frequency) => setFormData({ ...formData, recurringFrequency: frequency })}
            recurringDay={formData.recurringDay}
            onRecurringDayChange={(day) => setFormData({ ...formData, recurringDay: day })}
            recurringTime={formData.recurringTime}
            onRecurringTimeChange={(time) => setFormData({ ...formData, recurringTime: time })}
          />
          
          <FormFooterActions
            onCancel={() => setIsOpen(false)}
            onSubmit={handleSubmit}
            submitLabel="Create Request"
            isSubmitting={isSubmitting}
            isDisabled={
              !formData.roomNumber ||
              !formData.department ||
              formData.description.trim().length < 2
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  )
} 