import { Calendar } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { TimeInput } from '@/components/ui/time-input'

interface ScheduleDateTimeProps {
  dateTime: string // YYYY-MM-DDTHH:mm format
  onDateTimeChange: (dateTime: string) => void
  minDate: string
  isPastTime: boolean
  hotelTimezone: string
}

/**
 * Date and time picker for scheduled tasks
 */
export function ScheduleDateTime({
  dateTime,
  onDateTimeChange,
  minDate,
  isPastTime,
}: ScheduleDateTimeProps) {
  const date = dateTime.split('T')[0]
  const time = dateTime.split('T')[1] || '12:00'

  const handleDateChange = (newDate: string) => {
    onDateTimeChange(`${newDate}T${time}`)
  }

  const handleTimeChange = (newTime: string) => {
    onDateTimeChange(`${date}T${newTime}`)
  }

  return (
    <div className="space-y-3 pt-1">
      {/* Date */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Label htmlFor="scheduled-date" className="text-sm font-medium flex-shrink-0">
            Date
          </Label>
          <Input
            id="scheduled-date"
            type="date"
            value={date}
            onChange={(e) => handleDateChange(e.target.value)}
            min={minDate}
            className="h-10 rounded-lg flex-1"
          />
        </div>
      </div>

      {/* Time */}
      <TimeInput
        value={time.substring(0, 5)}
        onChange={handleTimeChange}
        label="Time"
        id="scheduled-time"
        showIcon={true}
        errorText={isPastTime ? 'Scheduled time cannot be in the past' : undefined}
      />
    </div>
  )
}

