import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { HelpCircle } from 'lucide-react'

interface PriorityCheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  id?: string
}

/**
 * Priority checkbox component with helper tooltip
 */
export function PriorityCheckbox({ checked, onChange, id = 'high-priority' }: PriorityCheckboxProps) {
  return (
    <div className="flex items-center space-x-2">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(checked) => onChange(checked === true)}
      />
      <Label htmlFor={id} className="text-sm font-medium leading-none cursor-pointer">
        High Priority
      </Label>
      <TooltipProvider>
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <button type="button" className="ml-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-full">
              <HelpCircle className="h-4 w-4 text-muted-foreground/70 hover:text-muted-foreground transition-colors cursor-help" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs bg-popover border shadow-md">
            <p className="text-xs leading-relaxed">High priority requests appear at the top and are highlighted</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}

