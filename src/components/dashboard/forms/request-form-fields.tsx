'use client'

import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatDepartmentName } from '@/lib/constants/departments'
import { sanitizeTextInput, sanitizeDigits } from '@/lib/utils'

interface RequestFormFieldsProps {
  roomNumber: string
  guestName: string
  department: string
  description: string
  onRoomNumberChange: (value: string) => void
  onGuestNameChange: (value: string) => void
  onDepartmentChange: (value: string) => void
  onDescriptionChange: (value: string) => void
  availableDepartments: string[]
  descriptionError?: string
  autoFocus?: boolean
}

export function RequestFormFields({
  roomNumber,
  guestName,
  department,
  description,
  onRoomNumberChange,
  onGuestNameChange,
  onDepartmentChange,
  onDescriptionChange,
  availableDepartments,
  descriptionError,
  autoFocus = false,
}: RequestFormFieldsProps) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="room-number">Room Number *</Label>
        <Input
          id="room-number"
          placeholder="e.g., 201"
          inputMode="numeric"
          pattern="[0-9]*"
          value={roomNumber}
          onChange={(e) => onRoomNumberChange(sanitizeDigits(e.target.value, 4))}
          className="h-10 rounded-lg"
          autoFocus={autoFocus}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="guest-name" className="text-sm font-medium">
          Guest Name (optional)
        </Label>
        <Input
          id="guest-name"
          placeholder="Enter guest name"
          value={guestName}
          onChange={(e) =>
            onGuestNameChange(sanitizeTextInput(e.target.value, { maxLength: 100 }))
          }
          className="h-10 rounded-lg"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="department">Department *</Label>
        <Select value={department} onValueChange={onDepartmentChange}>
          <SelectTrigger className="h-10 rounded-lg">
            <SelectValue placeholder="Select department" />
          </SelectTrigger>
          <SelectContent>
            {availableDepartments.map((dept: string) => (
              <SelectItem key={dept} value={dept}>
                {formatDepartmentName(dept)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description *</Label>
        <Textarea
          id="description"
          placeholder="Describe the request in detail..."
          value={description}
          onChange={(e) =>
            onDescriptionChange(
              sanitizeTextInput(e.target.value, { allowNewlines: true, maxLength: 1000 })
            )
          }
          className={`min-h-[100px] rounded-lg resize-none ${
            descriptionError ? 'border-red-500 focus-visible:ring-red-500' : ''
          }`}
        />
        {descriptionError && (
          <p className="text-xs text-red-500">{descriptionError}</p>
        )}
      </div>
    </div>
  )
}

