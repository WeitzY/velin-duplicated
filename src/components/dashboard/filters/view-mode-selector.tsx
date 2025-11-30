'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ChevronDown, LayoutDashboard, History, CalendarClock, Repeat, Check } from 'lucide-react'

export type ViewMode = 'active' | 'history' | 'scheduled' | 'recurring'

interface ViewModeSelectorProps {
  value: ViewMode
  onChange: (mode: ViewMode) => void
}

const VIEW_MODE_OPTIONS = [
  {
    value: 'active' as ViewMode,
    label: 'Active',
    icon: LayoutDashboard,
    description: 'Current active requests',
  },
  {
    value: 'history' as ViewMode,
    label: 'History',
    icon: History,
    description: 'Completed and cancelled',
  },
  {
    value: 'scheduled' as ViewMode,
    label: 'Scheduled',
    icon: CalendarClock,
    description: 'Future scheduled tasks',
  },
  {
    value: 'recurring' as ViewMode,
    label: 'Recurring',
    icon: Repeat,
    description: 'Recurring task templates',
  },
]

export function ViewModeSelector({ value, onChange }: ViewModeSelectorProps) {
  const currentMode = VIEW_MODE_OPTIONS.find((option) => option.value === value)
  const CurrentIcon = currentMode?.icon || LayoutDashboard

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="relative flex h-10 sm:h-11 w-full md:w-40 items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-semibold px-3"
        >
          <span className="flex items-center gap-2">
            <CurrentIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0" />
            <span>{currentMode?.label || 'Select View'}</span>
          </span>
          <ChevronDown className="absolute right-3 h-3.5 w-3.5 sm:h-4 sm:w-4 opacity-50 flex-shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {VIEW_MODE_OPTIONS.map((option, index) => {
          const Icon = option.icon
          const isSelected = option.value === value

          return (
            <div key={option.value}>
              {index === 1 && <DropdownMenuSeparator />}
              <DropdownMenuItem
                onClick={() => onChange(option.value)}
                className={`cursor-pointer ${isSelected ? 'bg-muted' : ''}`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{option.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {option.description}
                      </span>
                    </div>
                  </div>
                  {isSelected && <Check className="h-4 w-4 ml-2" />}
                </div>
              </DropdownMenuItem>
            </div>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

