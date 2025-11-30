'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Clock } from 'lucide-react'

interface TimeInputProps {
  value: string // Format: HH:MM
  onChange: (value: string) => void
  label?: string
  id?: string
  className?: string
  showIcon?: boolean
  helperText?: string
  errorText?: string
}

/**
 * Reusable time input component with 24-hour format validation
 */
export function TimeInput({
  value,
  onChange,
  label,
  id,
  className = '',
  showIcon = true,
  helperText = '24-hour format (e.g., 14:30 for 2:30 PM)',
  errorText,
}: TimeInputProps) {
  const [timeInput, setTimeInput] = useState(() => {
    return value.replace(':', '')
  })

  useEffect(() => {
    setTimeInput(value.replace(':', ''))
  }, [value])

  const formatTimeDisplay = (digits: string) => {
    if (digits.length <= 2) {
      return digits
    }
    return `${digits.substring(0, 2)}${digits.length > 2 ? ':' : ''}${digits.substring(2, 4)}`
  }

  const applyTimeValue = (digits: string) => {
    let hours = parseInt(digits.substring(0, 2), 10) || 0
    let minutes = parseInt(digits.substring(2, 4), 10) || 0
    hours = Math.min(23, Math.max(0, hours))
    minutes = Math.min(59, Math.max(0, minutes))
    const normalizedDigits = `${String(hours).padStart(2, '0')}${String(minutes).padStart(2, '0')}`
    const formattedTime = `${normalizedDigits.substring(0, 2)}:${normalizedDigits.substring(2, 4)}`
    onChange(formattedTime)
    setTimeInput(normalizedDigits)
  }

  const handleInputChange = (inputValue: string) => {
    const cleaned = inputValue.replace(/[^0-9]/g, '').substring(0, 4)
    setTimeInput(cleaned)
    if (cleaned.length === 4) {
      applyTimeValue(cleaned)
    }
  }

  const handleBlur = () => {
    if (timeInput.length === 4) {
      applyTimeValue(timeInput)
    } else {
      setTimeInput(value.replace(':', ''))
    }
  }

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center gap-3">
          {showIcon && <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
          <Label htmlFor={id} className="text-sm font-medium flex-shrink-0">
            {label}
          </Label>
        </div>
      )}
      <div className={showIcon && label ? 'pl-7' : ''}>
        <Input
          id={id}
          type="text"
          placeholder="0000"
          value={formatTimeDisplay(timeInput)}
          onChange={(e) => handleInputChange(e.target.value)}
          onBlur={handleBlur}
          className={`h-10 rounded-lg font-mono tracking-wider ${className}`}
          maxLength={5}
          inputMode="numeric"
        />
        {errorText && <p className="text-xs text-destructive mt-1">{errorText}</p>}
        {helperText && !errorText && <p className="text-xs text-muted-foreground mt-1">{helperText}</p>}
      </div>
    </div>
  )
}

