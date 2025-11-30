'use client'

import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowUpCircle } from 'lucide-react'
import { ScheduleDateTime } from '../forms/schedule/schedule-date-time'
import { RecurringConfig } from '../forms/schedule/recurring-config'
import { isLocalInputInPast } from '@/lib/utils/timezone'

interface EditScheduleSectionProps {
  isHighPriority: boolean
  onHighPriorityChange: (value: boolean) => void
  isScheduled: boolean
  scheduledDateTime: string
  onScheduledDateTimeChange: (value: string) => void
  isRecurring: boolean
  recurringFrequency: 'daily' | 'weekly' | 'biweekly' | 'monthly'
  recurringDay: number | null
  recurringTime: string
  onRecurringFrequencyChange: (value: 'daily' | 'weekly' | 'biweekly' | 'monthly') => void
  onRecurringDayChange: (value: number | null) => void
  onRecurringTimeChange: (value: string) => void
  hotelTimezone: string
}

export function EditScheduleSection({
  isHighPriority,
  onHighPriorityChange,
  isScheduled,
  scheduledDateTime,
  onScheduledDateTimeChange,
  isRecurring,
  recurringFrequency,
  recurringDay,
  recurringTime,
  onRecurringFrequencyChange,
  onRecurringDayChange,
  onRecurringTimeChange,
  hotelTimezone,
}: EditScheduleSectionProps) {
  return (
    <>
      {/* High Priority Checkbox */}
      <div className="flex items-center space-x-2 py-2">
        <Checkbox
          id="high-priority-edit"
          checked={isHighPriority}
          onCheckedChange={(checked) => onHighPriorityChange(checked === true)}
        />
        <Label
          htmlFor="high-priority-edit"
          className="text-sm font-medium leading-none cursor-pointer"
        >
          High Priority
        </Label>
      </div>

      {/* Scheduling/Recurring Update Section */}
      {(isScheduled || isRecurring) && (
        <div className="rounded-lg border border-border/50 p-4 space-y-4 bg-muted/20 mt-2">
          <Label className="text-sm font-medium flex items-center gap-2 mb-2">
            <span className="bg-transparent p-0 text-muted-foreground">
              <ArrowUpCircle className="h-4 w-4" />
            </span>
            {isScheduled ? 'Update Schedule' : 'Update Recurring Settings'}
          </Label>

          {isScheduled && (
            <ScheduleDateTime
              dateTime={scheduledDateTime}
              onDateTimeChange={onScheduledDateTimeChange}
              minDate={new Date().toISOString().slice(0, 10)}
              isPastTime={isLocalInputInPast(scheduledDateTime, hotelTimezone)}
              hotelTimezone={hotelTimezone}
            />
          )}

          {isRecurring && (
            <RecurringConfig
              frequency={recurringFrequency}
              onFrequencyChange={onRecurringFrequencyChange}
              day={recurringDay}
              onDayChange={onRecurringDayChange}
              time={recurringTime}
              onTimeChange={onRecurringTimeChange}
            />
          )}
        </div>
      )}
    </>
  )
}

