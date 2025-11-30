import { Button } from '@/components/ui/button'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { cn } from '@/lib/utils'
import { Info } from 'lucide-react'
import type { RequestsTableRow } from '../table/requests-table'
import { StatusBadge } from './status-badge'
import { RequestDetailsList } from './request-details-list'
import {
  buildRecurringDetails,
  buildHistoryDetails,
  buildActiveDetails,
  getPriorityLabel
} from './status-detail-builder'

interface RequestStatusHoverCardProps {
  request: RequestsTableRow
  isHistoryMode: boolean
  desktopTime: string
  triggerClassName?: string
  iconClassName?: string
  hotelTimezone?: string
}

const hoverCardBaseClasses =
  'w-72 sm:w-80 rounded-xl border border-border/60 bg-card/95 shadow-xl p-4 space-y-4 backdrop-blur supports-[backdrop-filter]:backdrop-blur-md transition-all duration-200'

export function RequestStatusHoverCard({
  request,
  isHistoryMode,
  desktopTime,
  triggerClassName,
  iconClassName,
  hotelTimezone = 'UTC'
}: RequestStatusHoverCardProps) {
  const isRecurringTask = request.fullRequest?.status === 'recurring'

  // Build detail rows based on request type
  let detailRows
  if (isRecurringTask) {
    detailRows = buildRecurringDetails(request, hotelTimezone)
  } else if (isHistoryMode) {
    detailRows = buildHistoryDetails(request, hotelTimezone)
  } else {
    detailRows = buildActiveDetails(request, desktopTime, hotelTimezone)
  }

  // Add priority to the end
  if (request.priority) {
    detailRows.push({
      label: 'Priority',
      value: getPriorityLabel(request.priority)
    })
  }

  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          className={cn(
            'h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/20',
            triggerClassName
          )}
        >
          <Info className={cn('h-4 w-4 text-[#8FB8FF]', iconClassName)} />
        </Button>
      </HoverCardTrigger>
      <HoverCardContent sideOffset={12} className={hoverCardBaseClasses}>
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-foreground">
            Request Status
          </h4>
          <StatusBadge status={request.fullRequest?.status || request.status} />
        </div>
        <RequestDetailsList details={detailRows} />
      </HoverCardContent>
    </HoverCard>
  )
}
