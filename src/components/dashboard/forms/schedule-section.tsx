'use client'

import { useState, useEffect } from 'react'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ChevronDown, ChevronUp, Calendar } from 'lucide-react'
import { isLocalInputInPast, convertUTCToHotelInput } from '@/lib/utils/timezone'
import { PriorityCheckbox } from './schedule/priority-checkbox'
import { ScheduleDateTime } from './schedule/schedule-date-time'
import { RecurringConfig } from './schedule/recurring-config'

interface ScheduleSectionProps {
  isScheduled: boolean
  scheduledDateTime: string // Local datetime string for input (YYYY-MM-DDTHH:mm)
  onScheduledChange: (isScheduled: boolean) => void
  onDateTimeChange: (dateTime: string) => void
  hotelTimezone?: string
  // High priority
  isHighPriority?: boolean
  onHighPriorityChange?: (isHigh: boolean) => void
  // Recurring
  isRecurring?: boolean
  onRecurringChange?: (isRecurring: boolean) => void
  recurringFrequency?: 'daily' | 'weekly' | 'biweekly' | 'monthly'
  onFrequencyChange?: (frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly') => void
  recurringDay?: number | null
  onRecurringDayChange?: (day: number | null) => void
  recurringTime?: string
  onRecurringTimeChange?: (time: string) => void
}

export function ScheduleSection({
  isScheduled,
  scheduledDateTime,
  onScheduledChange,
  onDateTimeChange,
  isHighPriority = false,
  onHighPriorityChange,
  isRecurring = false,
  onRecurringChange,
  recurringFrequency = 'daily',
  onFrequencyChange,
  recurringDay = null,
  onRecurringDayChange,
  recurringTime = '12:00',
  onRecurringTimeChange,
  hotelTimezone = 'UTC',
}: ScheduleSectionProps) {
  const [isOpen, setIsOpen] = useState(false)

  // Reset checkboxes when Advanced Options is closed
  useEffect(() => {
    if (!isOpen) {
      if (isScheduled) onScheduledChange(false)
      if (isRecurring && onRecurringChange) onRecurringChange(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const isPastTime = isScheduled && isLocalInputInPast(scheduledDateTime, hotelTimezone)
  const minHotelDate = convertUTCToHotelInput(new Date().toISOString(), hotelTimezone).split('T')[0] || ''

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-2">
      <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:bg-muted/50 rounded-lg px-2 transition-colors">
        <span className="text-sm font-medium flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          Advanced Options
        </span>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </CollapsibleTrigger>

      <CollapsibleContent className="space-y-3 pt-2">
        <div className="rounded-lg border border-border/50 p-4 space-y-4 bg-muted/20">
          {/* High Priority */}
          {onHighPriorityChange && (
            <PriorityCheckbox checked={isHighPriority} onChange={onHighPriorityChange} />
          )}

          {/* Schedule checkbox */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="schedule-enabled"
              checked={isScheduled}
              disabled={isRecurring}
              onCheckedChange={(checked) => {
                onScheduledChange(checked === true)
                if (checked && isRecurring && onRecurringChange) {
                  onRecurringChange(false)
                }
              }}
            />
            <Label
              htmlFor="schedule-enabled"
              className={`text-sm font-medium leading-none ${
                isRecurring ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
              }`}
            >
              Schedule for later
            </Label>
          </div>

          {/* Scheduling fields (shown when enabled) */}
          {isScheduled && (
            <ScheduleDateTime
              dateTime={scheduledDateTime}
              onDateTimeChange={onDateTimeChange}
              minDate={minHotelDate}
              isPastTime={isPastTime}
              hotelTimezone={hotelTimezone}
            />
          )}

          {/* Recurring checkbox */}
          {onRecurringChange && (
            <>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="recurring-enabled"
                  checked={isRecurring}
                  disabled={isScheduled}
                  onCheckedChange={(checked) => {
                    onRecurringChange(checked === true)
                    if (checked && isScheduled) {
                      onScheduledChange(false)
                    }
                  }}
                />
                <Label
                  htmlFor="recurring-enabled"
                  className={`text-sm font-medium leading-none ${
                    isScheduled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    Make this a recurring task
                  </span>
                </Label>
              </div>

              {/* Recurring configuration fields (shown when enabled) */}
              {isRecurring && onFrequencyChange && onRecurringDayChange && onRecurringTimeChange && (
                <RecurringConfig
                  frequency={recurringFrequency}
                  onFrequencyChange={onFrequencyChange}
                  day={recurringDay}
                  onDayChange={onRecurringDayChange}
                  time={recurringTime}
                  onTimeChange={onRecurringTimeChange}
                />
              )}
            </>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
