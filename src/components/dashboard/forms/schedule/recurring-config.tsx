import { Calendar } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TimeInput } from '@/components/ui/time-input'

interface RecurringConfigProps {
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly'
  onFrequencyChange: (frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly') => void
  day: number | null
  onDayChange: (day: number | null) => void
  time: string
  onTimeChange: (time: string) => void
}

/**
 * Recurring task configuration component
 */
export function RecurringConfig({
  frequency,
  onFrequencyChange,
  day,
  onDayChange,
  time,
  onTimeChange,
}: RecurringConfigProps) {
  const showDaySelector = frequency !== 'daily'

  // Generate day options based on frequency
  const getDayOptions = () => {
    if (frequency === 'weekly' || frequency === 'biweekly') {
      return [
        { value: 0, label: 'Sunday' },
        { value: 1, label: 'Monday' },
        { value: 2, label: 'Tuesday' },
        { value: 3, label: 'Wednesday' },
        { value: 4, label: 'Thursday' },
        { value: 5, label: 'Friday' },
        { value: 6, label: 'Saturday' },
      ]
    } else if (frequency === 'monthly') {
      return Array.from({ length: 31 }, (_, i) => ({
        value: i + 1,
        label: `Day ${i + 1}`,
      }))
    }
    return []
  }

  const dayOptions = getDayOptions()

  return (
    <div className="space-y-3 pt-1">
      {/* Frequency selector */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Label htmlFor="frequency" className="text-sm font-medium flex-shrink-0 w-24">
            Frequency
          </Label>
          <Select
            value={frequency}
            onValueChange={(val) => onFrequencyChange(val as 'daily' | 'weekly' | 'biweekly' | 'monthly')}
          >
            <SelectTrigger id="frequency" className="h-10 rounded-lg flex-1">
              <SelectValue placeholder="Select frequency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="biweekly">Every 2 Weeks</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Day selector (conditional) */}
      {showDaySelector && (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <Label htmlFor="scheduled-day" className="text-sm font-medium flex-shrink-0 w-24">
              {frequency === 'monthly' ? 'Day' : 'Day of Week'}
            </Label>
            <Select
              value={day?.toString() || ''}
              onValueChange={(val) => onDayChange(parseInt(val, 10))}
            >
              <SelectTrigger id="scheduled-day" className="h-10 rounded-lg flex-1">
                <SelectValue placeholder={`Select ${frequency === 'monthly' ? 'day' : 'day of week'}`} />
              </SelectTrigger>
              <SelectContent>
                {dayOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value.toString()}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground pl-8">
            {frequency === 'monthly'
              ? 'If a month has fewer days, the task will run on the last day of that month'
              : 'Task will run on this day each week'}
          </p>
        </div>
      )}

      {/* Time selector */}
      <TimeInput
        value={time}
        onChange={onTimeChange}
        label="Time"
        id="recurring-time"
        showIcon={true}
        className="flex-1"
      />

      {/* Summary */}
      <div className="pt-2 border-t border-border/50">
        <p className="text-sm font-medium text-foreground">
          <span className="font-medium">Summary: </span>
          {frequency === 'daily' && `This task will be created every day at ${time}`}
          {frequency === 'weekly' && day !== null && (
            `This task will be created every ${dayOptions.find((d) => d.value === day)?.label} at ${time}`
          )}
          {frequency === 'biweekly' && day !== null && (
            `This task will be created every other ${dayOptions.find((d) => d.value === day)?.label} at ${time}`
          )}
          {frequency === 'monthly' && day !== null && (
            `This task will be created on day ${day} of each month at ${time}`
          )}
        </p>
      </div>
    </div>
  )
}

