'use client'

import type { ReactNode } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface DepartmentFilterProps {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  className?: string
  icon?: ReactNode
  placeholderText?: string
  emptyStateText?: string
}

export function DepartmentFilter({
  value,
  onChange,
  options,
  className,
  icon,
  placeholderText = 'Departments',
  emptyStateText = 'No departments available'
}: DepartmentFilterProps) {
  const hasOptions = options.length > 0
  const safeValue = hasOptions ? value : undefined

  return (
    <Select value={safeValue} onValueChange={onChange} disabled={!hasOptions}>
      <SelectTrigger className={cn('h-10 sm:h-11 w-full rounded-xl font-semibold text-xs sm:text-sm px-3', className)}>
        {icon && <span className="flex-shrink-0">{icon}</span>}
        <SelectValue placeholder={placeholderText} />
      </SelectTrigger>
      <SelectContent>
        {hasOptions ? (
          <>
            <SelectItem value="all">All Departments</SelectItem>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </>
        ) : (
          <div className="px-3 py-2 text-sm text-muted-foreground">
            {emptyStateText}
          </div>
        )}
      </SelectContent>
    </Select>
  )
}


