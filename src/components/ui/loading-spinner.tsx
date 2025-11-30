import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LoadingSpinnerProps {
  /**
   * Size of the spinner
   * @default 'default' (h-8 w-8)
   */
  size?: 'sm' | 'default' | 'lg'
  /**
   * Optional text to display below the spinner
   */
  text?: string
  /**
   * Whether to center the spinner in its container
   * @default true
   */
  centered?: boolean
  /**
   * Custom className for the container
   */
  className?: string
}

const sizeClasses = {
  sm: 'h-5 w-5',
  default: 'h-8 w-8',
  lg: 'h-12 w-12',
}

export function LoadingSpinner({
  size = 'default',
  text,
  centered = true,
  className,
}: LoadingSpinnerProps) {
  const spinnerContent = (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <Loader2 className={cn(sizeClasses[size], 'animate-spin text-primary')} />
      {text && (
        <p className="text-sm font-medium text-muted-foreground">{text}</p>
      )}
    </div>
  )

  if (centered) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-12rem)]">
        {spinnerContent}
      </div>
    )
  }

  return spinnerContent
}

