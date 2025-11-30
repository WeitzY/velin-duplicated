'use client'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Check, RotateCcw, Pencil } from 'lucide-react'
import { TableCell, TableRow } from '@/components/ui/table'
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
  if (request.recurring_next_run) {
    time = formatTimeInHotelTimezone(request.recurring_next_run, hotelTimezone)
  } else if (request.recurring_time) {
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

interface RequestsTableRowProps {
  request: RequestsTableRow
  isHistoryMode: boolean
  viewMode?: 'active' | 'history' | 'scheduled' | 'recurring'
  onStatusUpdate: (requestId: string, newStatus: string) => void
  onReactivate?: (requestId: string) => void
  hotelTimezone?: string
}

export function RequestsTableRowComponent({
  request,
  isHistoryMode,
  viewMode = 'active',
  onStatusUpdate,
  onReactivate,
  hotelTimezone = 'UTC'
}: RequestsTableRowProps) {

  const handleComplete = () => onStatusUpdate(request.id, 'completed')
  const handleReactivate = () => onReactivate?.(request.id)

  const isScheduledView = viewMode === 'scheduled'
  const isRecurringView = viewMode === 'recurring'

  let desktopTime = '—'

  if (isRecurringView) {
    const summary = request.fullRequest ? formatRecurringSchedule(request.fullRequest as StaffNote, hotelTimezone) : '—'
    desktopTime = summary
  } else if (isHistoryMode && request.status === 'cancelled') {
    // For cancelled requests in history, show "Cancelled X time ago"
    const cancelledAt = request.fullRequest?.cancelled_on || request.fulfilled_at
    if (cancelledAt) {
      desktopTime = `cancelled ${formatDistanceToNow(new Date(cancelledAt), { addSuffix: true })}`
    } else {
      desktopTime = 'cancelled'
    }
  } else {
    const scheduledAt = request.fullRequest?.scheduled_for
    const reactivatedAt = request.fullRequest?.reactivated_on

    const timeSource = isScheduledView
      ? scheduledAt || reactivatedAt || request.created_at
      : isHistoryMode
        // In history mode, show ACTUAL completion time (fulfilled_at), not when it was scheduled
        ? request.fulfilled_at || request.created_at
        : scheduledAt || reactivatedAt || request.created_at

    if (timeSource) {
      desktopTime = formatDistanceToNow(new Date(timeSource), { addSuffix: true })
    }
  }

  const isHighPriority = request.priority === 'high'
  const isEscalated = request.fullRequest?.is_escalated

  // Distinct styling for pinned/high-priority tasks
  // Only apply special styling if NOT in history mode
  const rowClasses = (!isHistoryMode && (isEscalated || isHighPriority))
    ? 'bg-primary/10 hover:bg-primary/15 dark:bg-primary/10 dark:hover:bg-primary/20'
    : 'hover:bg-muted/40'

  return (
    <TableRow
      className={`group transition-all duration-200 border-b border-border/40 last:border-b-0 ${rowClasses}`}
    >
      <TableCell className="text-sm font-medium w-[100px] align-middle pl-4 xl:pl-6">
        <div className="flex flex-col gap-1">
          <span>{request.room}</span>
        </div>
      </TableCell>

      <TableCell className="w-[200px] align-middle">
        <span className="font-medium text-sm truncate max-w-[180px] block">
          {request.guest_name || 'Guest'}
        </span>
      </TableCell>

      <TableCell className="w-[140px] align-middle">
        <Badge
          variant="outline"
          className={`rounded-md px-2.5 py-0.5 font-medium border text-xs ${getDynamicDepartmentColor(request.department || 'general')}`}
        >
          {formatDepartmentName(request.department || 'general')}
        </Badge>
      </TableCell>

      <TableCell className="min-w-0 align-middle py-4 max-w-md">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm text-foreground/90 font-medium break-words leading-relaxed">
            {request.title}
          </span>

        </div>
      </TableCell>

      <TableCell className="text-muted-foreground text-sm w-[140px] text-right align-middle">
        <span className="whitespace-nowrap">{desktopTime}</span>
      </TableCell>

      <TableCell className="w-[140px] text-right align-middle pr-4 xl:pr-6">
        <div className="flex items-center justify-end gap-1">
          {isHistoryMode ? (
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full"
                onClick={handleReactivate}
                title="Re-activate request"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <RequestStatusHoverCard
                request={request}
                isHistoryMode
                desktopTime={desktopTime}
                iconClassName="h-4 w-4"
                hotelTimezone={hotelTimezone}
              />
            </div>
          ) : (
            <div className="flex items-center gap-1">
              {/* Complete Button - Primary Action */}
              {!isScheduledView && !isRecurringView && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10 rounded-full"
                  onClick={handleComplete}
                  title="Mark as completed"
                >
                  <Check className="h-4 w-4" />
                </Button>
              )}

              {/* Edit Button */}
              {request.fullRequest && (
                <EditRequestModal
                  request={request.fullRequest}
                  trigger={
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  }
                />
              )}

              {/* Details Button (Hover Card) */}
              <RequestStatusHoverCard
                request={request}
                isHistoryMode={false}
                desktopTime={desktopTime}
                triggerClassName="text-muted-foreground hover:text-blue-500"
                hotelTimezone={hotelTimezone}
              />
            </div>
          )}
        </div>
      </TableCell>
    </TableRow>
  )
}
