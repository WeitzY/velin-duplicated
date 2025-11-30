import { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface SectionHeaderProps {
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  filterComponent?: ReactNode
  actionButton?: ReactNode
  infoTooltip?: ReactNode
}

/**
 * Reusable section header with search, filters, and actions
 */
export function SectionHeader({
  searchPlaceholder = 'Search...',
  searchValue = '',
  onSearchChange,
  filterComponent,
  actionButton,
  infoTooltip,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-2 sm:gap-3 md:flex-row md:flex-wrap md:items-center">
      {/* Search Bar */}
      {onSearchChange && (
        <div className="w-full md:flex-1 md:min-w-[200px] lg:min-w-[240px]">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 h-10 sm:h-11 rounded-xl bg-background border-border/50 focus:bg-background transition-colors w-full text-sm sm:text-base"
            />
          </div>
        </div>
      )}

      {/* Filter Component */}
      {filterComponent && (
        <div className="w-full md:w-auto flex-shrink-0">
          {filterComponent}
        </div>
      )}

      {/* Info Tooltip and Action Button */}
      {(infoTooltip || actionButton) && (
        <div className="flex items-center gap-2 sm:gap-3 w-full md:w-auto md:flex-shrink-0 md:justify-end">
          {infoTooltip && (
            <div className="flex-shrink-0">
              {infoTooltip}
            </div>
          )}
          {actionButton && (
            <div className="flex-1 md:flex-initial">
              {actionButton}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

