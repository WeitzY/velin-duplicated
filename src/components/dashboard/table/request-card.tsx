'use client'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Check, RotateCcw, Pencil, Clock, Building2, User, MapPin } from 'lucide-react'
import { formatDepartmentName } from '@/lib/constants/departments'
import { formatDistanceToNow } from 'date-fns'
import { RequestStatusHoverCard } from '../status/request-status-hover-card'
import { EditRequestModal } from '../modals/edit-request-modal'
import type { RequestsTableRow } from './requests-table'
import { StaffNote } from '@/lib/types/requests'
import { formatTimeInHotelTimezone } from '@/lib/utils/timezone'
import { getDynamicDepartmentColor } from '@/lib/utils/colors'

// Helper function to format recurring task frequency with hotel timezone
function formatRecurringSchedule(request: StaffNote, hotelTimezone: string): string {
  if (!request || !request.recurring_frequency) return '—'

  // Extract time from recurring_time if available
  let time = '—'
  if (request.recurring_time) {
    const today = new Date().toISOString().split('T')[0]
    const utcDateTime = `${today}T${request.recurring_time}`
    time = formatTimeInHotelTimezone(utcDateTime, hotelTimezone)
  }

  const frequency = request.recurring_frequency
  const scheduledDay = request.recurring_day

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  switch (frequency) {
    case 'daily':
      return `Every day at ${time}`
    case 'weekly':
      if (scheduledDay !== null && scheduledDay !== undefined) {
        return `Every ${dayNames[scheduledDay]} at ${time}`
      }
      return `Every week at ${time}`
    case 'biweekly':
      if (scheduledDay !== null && scheduledDay !== undefined) {
        return `Every other ${dayNames[scheduledDay]} at ${time}`
      }
      return `Every 2 weeks at ${time}`
    case 'monthly':
      if (scheduledDay !== null && scheduledDay !== undefined) {
        const suffix = scheduledDay === 1 ? 'st' : scheduledDay === 2 ? 'nd' : scheduledDay === 3 ? 'rd' : 'th'
        return `${scheduledDay}${suffix} of every month at ${time}`
      }
      return `Monthly at ${time}`
    default:
      return `${frequency} at ${time}`
  }
}

interface RequestCardProps {
  request: RequestsTableRow
  isHistoryMode: boolean
  viewMode?: 'active' | 'history' | 'scheduled' | 'recurring'
  onStatusUpdate: (requestId: string, newStatus: string) => void
  onReactivate?: (requestId: string) => void
  hotelTimezone?: string
}

export function RequestCard({
  request,
  isHistoryMode,
  viewMode = 'active',
  onStatusUpdate,
  onReactivate,
  hotelTimezone = 'UTC'
}: RequestCardProps) {
  const handleComplete = () => onStatusUpdate(request.id, 'completed')
  const handleReactivate = () => onReactivate?.(request.id)

  const isScheduledView = viewMode === 'scheduled'
  const isRecurringView = viewMode === 'recurring'

  let timeDisplay = '—'

  if (isRecurringView) {
    const summary = request.fullRequest ? formatRecurringSchedule(request.fullRequest as StaffNote, hotelTimezone) : '—'
    timeDisplay = summary
  } else if (isHistoryMode && request.status === 'cancelled') {
    // For cancelled requests in history, show "Cancelled X time ago"
    const cancelledAt = request.fullRequest?.cancelled_on || request.fulfilled_at
    if (cancelledAt) {
      timeDisplay = `cancelled ${formatDistanceToNow(new Date(cancelledAt), { addSuffix: true })}`
    } else {
      timeDisplay = 'cancelled'
    }
  } else {
    const timeSource = isScheduledView && request.fullRequest?.scheduled_for
      ? request.fullRequest.scheduled_for
      : isHistoryMode
        // In history mode, show ACTUAL completion time (fulfilled_at), not when it was scheduled
        ? request.fulfilled_at || request.created_at
        : request.created_at

    if (timeSource) {
      timeDisplay = formatDistanceToNow(new Date(timeSource), { addSuffix: true })
    }
  }

  const isHighPriority = request.priority === 'high'
  const isEscalated = request.fullRequest?.is_escalated

  const cardClasses = (!isHistoryMode && (isEscalated || isHighPriority))
    ? 'bg-primary/10 border-primary/20 hover:bg-primary/15 dark:bg-primary/10 dark:hover:bg-primary/20'
    : 'bg-card border-border/50 hover:bg-muted/40'

  return (
    <div className={`rounded-xl border p-3.5 transition-all duration-200 ${cardClasses}`}>
      {/* Top Row: Room/Guest + Department + Actions */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        {/* Left: Room & Guest */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            <span className="text-sm font-semibold">{request.room}</span>
          </div>
          {request.guest_name && (
            <>
              <span className="text-muted-foreground/80">•</span>
              <div className="flex items-center gap-1 min-w-0">
                <User className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                <span className="text-sm font-semibold truncate">{request.guest_name}</span>
              </div>
            </>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-0.5 flex-shrink-0">
          {isHistoryMode ? (
            <>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full"
                onClick={handleReactivate}
                title="Re-activate request"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
              <RequestStatusHoverCard
                request={request}
                isHistoryMode
                desktopTime={timeDisplay}
                iconClassName="h-3.5 w-3.5"
                hotelTimezone={hotelTimezone}
              />
            </>
          ) : (
            <>
              {!isScheduledView && !isRecurringView && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10 rounded-full"
                  onClick={handleComplete}
                  title="Mark as completed"
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              )}
              {request.fullRequest && (
                <EditRequestModal
                  request={request.fullRequest}
                  trigger={
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground rounded-full"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  }
                />
              )}
              <RequestStatusHoverCard
                request={request}
                isHistoryMode={false}
                desktopTime={timeDisplay}
                triggerClassName="text-muted-foreground hover:text-blue-500"
                iconClassName="h-3.5 w-3.5"
                hotelTimezone={hotelTimezone}
              />
            </>
          )}
        </div>
      </div>

      {/* Message - Main content */}
      <p className="text-sm text-foreground/90 font-medium leading-relaxed break-words mb-4">
        {request.title}
      </p>

      {/* Footer: Department + Time */}
      <div className="flex items-center justify-between gap-2">
        <Badge
          variant="outline"
          className={`rounded-md px-2 py-0.5 text-[11px] font-medium border ${getDynamicDepartmentColor(request.department || 'general')}`}
        >
          <MapPin className="h-2.5 w-2.5 mr-1" />
          {formatDepartmentName(request.department || 'general')}
        </Badge>
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{timeDisplay}</span>
        </div>
      </div>
    </div>
  )
}


