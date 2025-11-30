import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  className?: string
}

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  completed: 'Completed',
  cancelled: 'Cancelled',
  recurring: 'Recurring',
  scheduled: 'Scheduled'
}

const statusTone: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200',
  cancelled: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200',
  recurring: 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-200',
  scheduled: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-200'
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium tracking-wide',
        statusTone[status],
        className
      )}
    >
      {statusLabels[status]}
    </span>
  )
}

