import { Info } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface InfoTooltipProps {
  content: string
  ariaLabel?: string
  className?: string
}

/**
 * Reusable info tooltip component
 */
export function InfoTooltip({ content, ariaLabel = 'Info', className }: InfoTooltipProps) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={`flex h-10 w-10 items-center justify-center rounded-full border border-border/50 bg-background/80 text-muted-foreground transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${className || ''}`}
            aria-label={ariaLabel}
          >
            <Info className="h-4 w-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs rounded-xl border border-border/40 bg-background/95 px-3 py-2 text-sm shadow-lg backdrop-blur">
          <p className="text-sm leading-relaxed text-foreground">{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

