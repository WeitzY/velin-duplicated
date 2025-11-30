import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  showAction?: boolean
  className?: string
}

/**
 * Reusable empty state component
 */
export function EmptyState({
  title,
  description,
  actionLabel = 'Get Started',
  onAction,
  showAction = true,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-20 text-center bg-muted/10 rounded-3xl border border-border/40 border-dashed ${className}`}>
      <h3 className="text-xl font-medium text-foreground mb-2">{title}</h3>
      <p className="text-muted-foreground mb-6 max-w-sm text-center">{description}</p>
      {showAction && onAction && (
        <Button onClick={onAction} className="h-11 rounded-xl">
          <Plus className="h-4 w-4 mr-2" />
          {actionLabel}
        </Button>
      )}
    </div>
  )
}

