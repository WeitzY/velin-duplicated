'use client'

import { useState, useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { STAFF_ROLES } from '@/lib/constants/roles'
import { AVAILABLE_DEPARTMENTS } from '@/lib/constants/departments'
import { sanitizeTextInput, sanitizeEmail } from '@/lib/utils'

interface StaffModalFormProps {
  formData: {
    name: string
    email: string
    role: string
    department: string[]
  }
  onFormChange: (field: string, value: string | string[]) => void
  onFieldBlur?: (field: string, value: string) => void
  isCreatingNew: boolean
  departments: string[]
  errors?: {
    name?: string
    email?: string
    role?: string
    department?: string
  }
}

export function StaffModalForm({ 
  formData, 
  onFormChange, 
  onFieldBlur,
  isCreatingNew, 
  departments,
  errors 
}: StaffModalFormProps) {
  const [isDepartmentOpen, setIsDepartmentOpen] = useState(false)

  const toggleDepartment = useCallback((value: string, event?: React.SyntheticEvent) => {
    event?.preventDefault()
    event?.stopPropagation()
    
    const currentDepts = formData.department
    if (currentDepts.includes(value)) {
      onFormChange('department', currentDepts.filter((dept) => dept !== value))
    } else {
      onFormChange('department', [...currentDepts, value])
    }
  }, [formData.department, onFormChange])

  return (
    <div className="space-y-6 py-4">
      <div className="space-y-2">
        <Label htmlFor="name" className="text-sm font-medium">Full Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => onFormChange('name', sanitizeTextInput(e.target.value, { maxLength: 100 }))}
          onBlur={(e) => onFieldBlur?.('name', sanitizeTextInput(e.target.value, { maxLength: 100, trimEdges: true }))}
          placeholder="Enter full name"
          className={`h-10 rounded-lg ${errors?.name ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
          autoFocus
          tabIndex={1}
        />
        {errors?.name && (
          <p className="text-sm text-red-500 mt-1.5">{errors.name}</p>
        )}
      </div>

      {isCreatingNew && (
        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => onFormChange('email', sanitizeEmail(e.target.value))}
            placeholder="Enter email address"
            className={`h-10 rounded-lg ${errors?.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
            tabIndex={2}
          />
          {errors?.email ? (
            <p className="text-sm text-red-500 mt-1.5">{errors.email}</p>
          ) : (
            <p className="text-xs text-muted-foreground mt-1.5">
              An invitation email will be sent to activate their account.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="role" className="text-sm font-medium">Role</Label>
          <Select 
            value={formData.role} 
            onValueChange={(value) => onFormChange('role', value)}
          >
            <SelectTrigger className="h-10 rounded-lg" tabIndex={3}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAFF_ROLES.map((role) => (
                <SelectItem key={role.value} value={role.value}>
                  {role.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Departments</Label>
          <Select 
            open={isDepartmentOpen}
            onOpenChange={setIsDepartmentOpen}
            value="_multi_select_placeholder_"
          >
            <SelectTrigger className={`h-10 rounded-lg ${errors?.department ? 'border-red-500' : ''}`} tabIndex={4}>
              <SelectValue placeholder="Select departments...">
                {(() => {
                  const selectedDepartments = formData.department
                  
                  if (selectedDepartments.length === 0) {
                    return <span className="text-muted-foreground">Select departments...</span>
                  }
                  
                  if (selectedDepartments.length === 1) {
                    const dept = selectedDepartments[0]
                    if (!dept) return 'Unknown'
                    const departmentInfo = AVAILABLE_DEPARTMENTS.find(d => d.code === dept)
                    return departmentInfo?.name || dept.charAt(0).toUpperCase() + dept.slice(1).replace('_', ' ')
                  }
                  
                  // Multiple departments: show first one + "..."
                  const firstDept = selectedDepartments[0]
                  if (!firstDept) return 'Unknown'
                  const departmentInfo = AVAILABLE_DEPARTMENTS.find(d => d.code === firstDept)
                  const firstName = departmentInfo?.name || firstDept.charAt(0).toUpperCase() + firstDept.slice(1).replace('_', ' ')
                  
                  return `${firstName}...`
                })()}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {departments.map((dept) => {
                const departmentInfo = AVAILABLE_DEPARTMENTS.find(d => d.code === dept)
                const displayName = departmentInfo 
                  ? departmentInfo.name 
                  : dept.charAt(0).toUpperCase() + dept.slice(1).replace('_', ' ')
                
                const selectedDepartments = formData.department
                const isSelected = selectedDepartments.includes(dept)
                
                return (
                  <SelectItem
                    key={dept}
                    value={dept}
                    className="cursor-pointer relative"
                    hideIndicator={true}
                    onSelect={(event) => toggleDepartment(dept, event)}
                    onPointerDown={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      toggleDepartment(dept, event)
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                        isSelected ? 'bg-primary border-primary' : 'border-muted-foreground/30'
                      }`}>
                        {isSelected && (
                          <svg className="w-3 h-3 text-primary-foreground" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" viewBox="0 0 24 24" stroke="currentColor">
                            <path d="M5 13l4 4L19 7"></path>
                          </svg>
                        )}
                      </div>
                      <span>{displayName}</span>
                    </div>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
          {errors?.department && (
            <p className="text-sm text-red-500 mt-1.5">{errors.department}</p>
          )}
        </div>
      </div>
    </div>
  )
}


