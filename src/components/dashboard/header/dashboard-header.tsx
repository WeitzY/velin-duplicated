'use client'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { CreateRequestModal } from '../modals/create-request-modal'
import { DepartmentFilter } from '../filters/department-filter'
import { ViewModeSelector, type ViewMode } from '../filters/view-mode-selector'
import { Search, Plus, SlidersHorizontal } from 'lucide-react'

interface DashboardHeaderProps {
  viewMode: ViewMode
  searchTerm: string
  onSearchChange: (value: string) => void
  onViewModeChange: (mode: ViewMode) => void
  departmentFilter: string
  onDepartmentFilterChange: (department: string) => void
  departmentOptions: { value: string; label: string }[]
  showDepartmentFilter?: boolean
}

const VIEW_MODE_CONFIG: Record<ViewMode, { title: string; subtitle: string }> = {
  active: {
    title: 'Active Requests',
    subtitle: 'Manage ongoing guest requests and tasks'
  },
  history: {
    title: 'Request History',
    subtitle: 'View completed and cancelled requests'
  },
  scheduled: {
    title: 'Scheduled Tasks',
    subtitle: 'Manage tasks scheduled for future dates'
  },
  recurring: {
    title: 'Recurring Tasks',
    subtitle: 'Manage tasks that repeat automatically'
  },
}

export function DashboardHeader({
  viewMode,
  searchTerm,
  onSearchChange,
  onViewModeChange,
  departmentFilter,
  onDepartmentFilterChange,
  departmentOptions,
  showDepartmentFilter = true
}: DashboardHeaderProps) {

  const config = VIEW_MODE_CONFIG[viewMode]

  return (
    <div className="space-y-3 sm:space-y-4 px-1 py-2">
      {/* Dynamic Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{config.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">{config.subtitle}</p>
      </div>

      <div className="flex flex-col gap-2 sm:gap-3 md:flex-row md:flex-wrap md:items-center">
        <div className="w-full md:flex-1 md:min-w-[200px] lg:min-w-[240px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search requests..."
              className="h-10 sm:h-11 w-full pl-10 rounded-xl border-border/50 text-sm sm:text-base"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>

        <div className="w-full md:w-auto flex-shrink-0">
          <CreateRequestModal
            trigger={
              <Button
                className="flex h-10 sm:h-11 w-full md:w-auto items-center justify-center gap-2 rounded-xl bg-primary text-xs sm:text-sm font-semibold text-primary-foreground hover:bg-primary/90 px-4"
                aria-label="Create new request"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span>New Request</span>
              </Button>
            }
          />
        </div>

        {showDepartmentFilter && (
          <div className="w-full md:w-48 flex-shrink-0">
            <DepartmentFilter
              value={departmentFilter}
              onChange={onDepartmentFilterChange}
              options={departmentOptions}
              icon={<SlidersHorizontal className="h-4 w-4 text-muted-foreground" />}
              placeholderText="Departments"
              emptyStateText="No departments"
              className="w-full md:w-48"
            />
          </div>
        )}

        {/* View Mode Selector - Replaces History/Dashboard toggle */}
        <div className="w-full md:w-40 flex-shrink-0">
          <ViewModeSelector value={viewMode} onChange={onViewModeChange} />
        </div>
      </div>
    </div>
  )
}
