import type { RequestsTableRow } from '../table/requests-table'
import { formatInHotelTimezone, formatDateInHotelTimezone, formatTimeInHotelTimezone } from '@/lib/utils/timezone'

interface DetailRow {
  label: string
  value?: string
}

export function buildRecurringDetails(
  request: RequestsTableRow,
  hotelTimezone: string
): DetailRow[] {
  const detailRows: DetailRow[] = []
  const recurringRequest = request.fullRequest

  // Edited fields
  if (recurringRequest?.edited_at) {
    detailRows.push({
      label: 'Edited On',
      value: formatInHotelTimezone(recurringRequest.edited_at, hotelTimezone)
    })
    if (recurringRequest.edited_by_name) {
      detailRows.push({
        label: 'Edited By',
        value: recurringRequest.edited_by_name
      })
    }
  } else if (request.edited_at) {
    detailRows.push({
      label: 'Edited On',
      value: formatInHotelTimezone(request.edited_at, hotelTimezone)
    })
    if (request.edited_by_name) {
      detailRows.push({
        label: 'Edited By',
        value: request.edited_by_name
      })
    }
  }

  // Created At
  if (recurringRequest?.created_at) {
    detailRows.push({
      label: 'Created At',
      value: formatInHotelTimezone(recurringRequest.created_at, hotelTimezone)
    })
  }

  if (recurringRequest?.created_by_name) {
    detailRows.push({
      label: 'Created By',
      value: recurringRequest.created_by_name
    })
  }

  // Next Run
  if (recurringRequest?.recurring_next_run) {
    const nextRunDate = formatDateInHotelTimezone(recurringRequest.recurring_next_run, hotelTimezone)
    const nextRunTime = formatTimeInHotelTimezone(recurringRequest.recurring_next_run, hotelTimezone)
    detailRows.push({
      label: 'Next Run',
      value: `${nextRunDate}, ${nextRunTime}`
    })
  }

  // Last Run
  if (recurringRequest?.recurring_last_run) {
    const lastRunDate = formatDateInHotelTimezone(recurringRequest.recurring_last_run, hotelTimezone)
    const lastRunTime = formatTimeInHotelTimezone(recurringRequest.recurring_last_run, hotelTimezone)
    detailRows.push({
      label: 'Last Run',
      value: `${lastRunDate}, ${lastRunTime}`
    })
  } else {
    detailRows.push({
      label: 'Last Run',
      value: 'Never'
    })
  }

  // Frequency
  if (recurringRequest?.recurring_frequency) {
    const frequencyLabel = recurringRequest.recurring_frequency.charAt(0).toUpperCase() + recurringRequest.recurring_frequency.slice(1)
    detailRows.push({
      label: 'Frequency',
      value: frequencyLabel
    })
  }

  // Scheduled Time
  if (recurringRequest?.recurring_next_run) {
    const scheduledTime = formatTimeInHotelTimezone(recurringRequest.recurring_next_run, hotelTimezone)
    detailRows.push({
      label: 'Scheduled Time',
      value: scheduledTime
    })
  }

  return detailRows
}

export function buildHistoryDetails(
  request: RequestsTableRow,
  hotelTimezone: string
): DetailRow[] {
  const detailRows: DetailRow[] = []

  // Edited fields
  if (request.edited_at) {
    detailRows.push({
      label: 'Edited On',
      value: formatInHotelTimezone(request.edited_at, hotelTimezone)
    })
    if (request.edited_by_name) {
      detailRows.push({
        label: 'Edited By',
        value: request.edited_by_name
      })
    }
  }

  // Cancelled or Completed info
  if (request.status === 'cancelled') {
    if (request.fullRequest?.cancelled_on) {
      detailRows.push({
        label: 'Cancelled On',
        value: formatInHotelTimezone(request.fullRequest.cancelled_on, hotelTimezone)
      })
    } else if (request.completedAt) {
      detailRows.push({
        label: 'Cancelled On',
        value: request.completedAt
      })
    }

    if (request.fullRequest?.cancelled_by_name) {
      detailRows.push({
        label: 'Cancelled By',
        value: request.fullRequest.cancelled_by_name
      })
    } else if (request.fulfilled_by_name) {
      detailRows.push({
        label: 'Cancelled By',
        value: request.fulfilled_by_name
      })
    }
  } else {
    if (request.completedAt) {
      detailRows.push({
        label: 'Completed On',
        value: request.fulfilled_at ? formatInHotelTimezone(request.fulfilled_at, hotelTimezone) : request.completedAt
      })
    }
    if (request.fulfilled_by_name) {
      detailRows.push({
        label: 'Completed By',
        value: request.fulfilled_by_name
      })
    }
  }

  // Created info
  if (request.created_at) {
    detailRows.push({
      label: 'Created On',
      value: formatInHotelTimezone(request.created_at, hotelTimezone)
    })
  }
  if (request.created_by_name) {
    detailRows.push({
      label: 'Created By',
      value: request.created_by_name
    })
  }

  return detailRows
}

export function buildActiveDetails(
  request: RequestsTableRow,
  desktopTime: string,
  hotelTimezone: string
): DetailRow[] {
  const detailRows: DetailRow[] = []

  // Edited fields
  if (request.edited_at) {
    detailRows.push({
      label: 'Edited On',
      value: formatInHotelTimezone(request.edited_at, hotelTimezone)
    })
    if (request.edited_by_name) {
      detailRows.push({
        label: 'Edited By',
        value: request.edited_by_name
      })
    }
  }

  // Scheduled vs regular task logic
  const isScheduledContext = request.fullRequest?.status === 'scheduled'

  if (isScheduledContext && request.fullRequest?.scheduled_for) {
    const scheduledValue = formatInHotelTimezone(request.fullRequest.scheduled_for, hotelTimezone)
    detailRows.push({
      label: 'Scheduled For',
      value: scheduledValue
    })

    if (request.created_at) {
      detailRows.push({
        label: 'Created At',
        value: formatInHotelTimezone(request.created_at, hotelTimezone)
      })
    }
  } else {
    const scheduledAt = request.fullRequest?.scheduled_for
    const effectiveCreatedAt = scheduledAt || request.created_at
    const createdValue = effectiveCreatedAt ? formatInHotelTimezone(effectiveCreatedAt, hotelTimezone) : desktopTime
    detailRows.push({
      label: 'Created At',
      value: createdValue
    })
  }

  if (request.created_by_name) {
    detailRows.push({
      label: 'Created By',
      value: request.created_by_name
    })
  }

  // Reactivation info
  const scheduledAtForReactivationCheck = request.fullRequest?.scheduled_for
  if (request.fullRequest?.reactivated_on && !scheduledAtForReactivationCheck) {
    detailRows.push({
      label: 'Reactivated On',
      value: formatInHotelTimezone(request.fullRequest.reactivated_on, hotelTimezone)
    })
    if (request.fullRequest.reactivated_by_name) {
      detailRows.push({
        label: 'Reactivated By',
        value: request.fullRequest.reactivated_by_name
      })
    }
  }

  // Escalation info
  if (request.fullRequest?.is_escalated) {
    if (request.fullRequest.escalated_at) {
      detailRows.push({
        label: 'Escalated On',
        value: formatInHotelTimezone(request.fullRequest.escalated_at, hotelTimezone)
      })
    }
    if (request.fullRequest.escalated_by_name) {
      detailRows.push({
        label: 'Escalated By',
        value: request.fullRequest.escalated_by_name
      })
    }
  }

  return detailRows
}

export function getPriorityLabel(priority: string): string {
  if (priority === 'high') return 'High'
  if (priority === 'urgent') return 'Urgent'
  if (priority === 'low') return 'Low'
  return 'Normal'
}

