'use client'

import { useState, useEffect } from 'react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { StaffModalForm } from './staff-form'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Database } from '@/lib/supabase/types'
import { sanitizeTextInput } from '@/lib/utils'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

interface StaffManagementModalProps {
  isOpen: boolean
  onClose: () => void
  editingStaff: HotelStaff | null
  isCreating: boolean
  isUpdating: boolean
  onSave: (data: {
    name: string
    email: string
    role: string
    department: string[]
  }) => Promise<void>
}

export function StaffManagementModal({
  isOpen,
  onClose,
  editingStaff,
  isCreating,
  isUpdating,
  onSave
}: StaffManagementModalProps) {
  const { hotel } = useHotelManagement()
  const [formData, setFormData] = useState<{
    name: string
    email: string
    role: string
    department: string[]
  }>({
    name: '',
    email: '',
    role: 'staff',
    department: []
  })
  const [errors, setErrors] = useState<{
    name?: string
    email?: string
    role?: string
    department?: string
  }>({})

  // Ensure values are never undefined to prevent controlled/uncontrolled input errors
  const safeFormData = {
    name: formData.name || '',
    email: formData.email || '',
    role: formData.role || 'staff',
    department: formData.department || []
  }

  const isCreatingNew = !editingStaff

  useEffect(() => {
    // Clear errors when modal opens
    setErrors({})
    
    if (editingStaff) {
      // Convert single department to array for backward compatibility
      const departments = editingStaff.department 
        ? (Array.isArray(editingStaff.department) 
            ? editingStaff.department 
            : [editingStaff.department])
        : []
      
      setFormData({
        name: editingStaff.name || '',
        email: '',
        role: editingStaff.role || 'staff',
        department: departments
      })
    } else {
      setFormData({
        name: '',
        email: '',
        role: 'staff',
        department: []
      })
    }
  }, [editingStaff, hotel?.departments, isOpen])

  const handleFormChange = (field: string, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error for this field when user starts typing
    if (errors[field as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const handleFieldBlur = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSave = async () => {
    // Clear previous errors
    setErrors({})
    const newErrors: typeof errors = {}

    // Ensure at least one department is selected
    const departments = Array.isArray(formData.department) ? formData.department : [formData.department]
    
    const sanitized = {
      name: sanitizeTextInput(formData.name, { maxLength: 100, trimEdges: true }),
      email: formData.email,
      role: formData.role,
      department: departments // Keep as array
    }
    
    // Validation
    if (!sanitized.name.trim()) {
      newErrors.name = 'Full name is required'
    }
    
    if (isCreatingNew && !sanitized.email.includes('@')) {
      newErrors.email = 'Please enter a valid email address'
    }
    
    if (!sanitized.role) {
      newErrors.role = 'Please select a role'
    }
    
    if (departments.length === 0) {
      newErrors.department = 'Please select at least one department'
    }

    // If there are errors, show them and don't submit
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    
    try {
      await onSave(sanitized)
    } catch (e) {
      if (e instanceof z.ZodError) {
        const issue = e.issues?.[0]
        if (issue && issue.path) {
          const field = issue.path[0] as keyof typeof errors
          setErrors({ [field]: issue.message })
        }
      }
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[min(540px,95vw)] sm:max-w-[520px] rounded-2xl max-h-[82vh] sm:max-h-[88vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-xl font-semibold">
            {isCreatingNew ? 'Add New Staff Member' : 'Edit Staff Member'}
          </DialogTitle>
        </DialogHeader>
        
        <StaffModalForm
          formData={safeFormData}
          onFormChange={handleFormChange}
          onFieldBlur={handleFieldBlur}
          isCreatingNew={isCreatingNew}
          departments={hotel?.departments || ['frontdesk']}
          errors={errors}
        />

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={onClose}
            className="h-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            tabIndex={7}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isCreating || isUpdating}
            className="h-10 rounded-lg bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            tabIndex={8}
          >
            {(isCreating || isUpdating) ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : null}
            {isCreatingNew ? 'Send Invite' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
} 