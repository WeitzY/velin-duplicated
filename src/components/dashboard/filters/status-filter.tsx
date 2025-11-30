'use client'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface StatusFilterProps {
  value: string[]
  onChange: (statuses: string[]) => void
  options: { value: string; label: string }[]
  label?: string
  className?: string
}

export function StatusFilter({ value, onChange, options, className }: StatusFilterProps) {
  const handleChange = (selectedValue: string) => {
    if (selectedValue === 'all') {
      onChange(options.map(opt => opt.value))
    } else {
      onChange([selectedValue])
    }
  }

  const displayValue = value.length === options.length ? 'all' : value[0] || 'all'

  return (
    <Select value={displayValue} onValueChange={handleChange}>
      <SelectTrigger className={cn('h-11 w-full rounded-xl md:w-40', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All Status</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
} 