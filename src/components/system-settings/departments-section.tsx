'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Loader2, Edit3, MapPin, Plus, X } from 'lucide-react'
import type { Database } from '@/lib/supabase/types'
import { toast } from 'sonner'

type Hotel = Database['public']['Tables']['hotels']['Row']

interface DepartmentsSectionProps {
  hotel: Hotel
  isUpdating: boolean
  onUpdate: (updates: { departments: string[] }) => Promise<Hotel | null>
  canManage?: boolean
}

const AVAILABLE_DEPARTMENTS = [
  { code: 'front_desk', name: 'Front Desk' },
  { code: 'housekeeping', name: 'Housekeeping' },
  { code: 'maintenance', name: 'Maintenance' },
  { code: 'kitchen', name: 'Kitchen' },
  { code: 'food_beverage', name: 'Food & Beverage' },
  { code: 'concierge', name: 'Concierge' },
  { code: 'security', name: 'Security' },
  { code: 'management', name: 'Management' },
  { code: 'laundry', name: 'Laundry' },
  { code: 'spa', name: 'Spa' }
]

export function DepartmentsSection({ hotel, isUpdating, onUpdate, canManage = true }: DepartmentsSectionProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingDepartments, setEditingDepartments] = useState<string[]>([])
  const [customDepartmentName, setCustomDepartmentName] = useState('')

  const formatDepartmentName = (dept: string) => {
    const departmentInfo = AVAILABLE_DEPARTMENTS.find(d => d.code === dept)
    return departmentInfo ? departmentInfo.name : dept.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
  }

  const startEditing = () => {
    setIsEditing(true)
    setEditingDepartments([...hotel.departments || []])
  }

  const cancelEdit = () => {
    setIsEditing(false)
    setEditingDepartments([])
    setCustomDepartmentName('')
  }

  const saveChanges = async () => {
    if (editingDepartments.length === 0) {
      toast.error('Please select at least one department')
      return
    }
    try {
      await onUpdate({ departments: editingDepartments })
      setIsEditing(false)
      setCustomDepartmentName('')
    } catch (error) {
      console.error('Error saving departments:', error)
    }
  }

  const toggleDepartment = (departmentCode: string) => {
    if (editingDepartments.includes(departmentCode)) {
      setEditingDepartments(editingDepartments.filter(d => d !== departmentCode))
    } else {
      setEditingDepartments([...editingDepartments, departmentCode])
    }
  }

  const addCustomDepartment = () => {
    if (!customDepartmentName.trim()) {
      toast.error('Please enter a department name')
      return
    }
    
    // Convert to snake_case format
    const departmentCode = customDepartmentName
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '')
    
    if (!departmentCode) {
      toast.error('Please enter a valid department name')
      return
    }
    
    if (editingDepartments.includes(departmentCode)) {
      toast.error('This department already exists')
      return
    }
    
    setEditingDepartments([...editingDepartments, departmentCode])
    setCustomDepartmentName('')
    toast.success('Custom department added')
  }

  const removeCustomDepartment = (dept: string) => {
    // Only allow removing custom departments (not in AVAILABLE_DEPARTMENTS)
    const isCustom = !AVAILABLE_DEPARTMENTS.find(d => d.code === dept)
    if (isCustom) {
      setEditingDepartments(editingDepartments.filter(d => d !== dept))
    }
  }

  return (
    <Card className="rounded-2xl border-0 shadow-sm bg-transparent backdrop-blur">
      <CardHeader className="px-0 sm:px-0 pb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl font-semibold">Departments</CardTitle>
            </div>
          </div>
          {!isEditing && canManage ? (
            <Button 
              onClick={startEditing} 
              variant="outline"
              size="sm"
              className="h-10 rounded-xl gap-2 font-medium bg-background/50 hover:bg-background border-border/50"
            >
              <Edit3 className="h-4 w-4" />
              Edit
            </Button>
          ) : isEditing ? (
            <div className="flex gap-2">
              <Button onClick={cancelEdit} variant="outline" size="sm" className="h-10 rounded-xl">
                Cancel
              </Button>
              <Button onClick={saveChanges} disabled={isUpdating} size="sm" className="h-10 rounded-xl bg-primary hover:bg-primary/90">
                {isUpdating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Save Changes
              </Button>
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="px-0 sm:px-0 space-y-4">
        {!isEditing ? (
          <div className="p-6 rounded-2xl bg-card/50 border border-border/50">
            <div className="flex flex-wrap gap-2">
              {hotel.departments?.map((dept) => (
                <Badge key={dept} variant="outline" className="text-sm px-3 py-1.5 bg-background/50 border-border/50 font-normal">
                  {formatDepartmentName(dept)}
                </Badge>
              )) || <p className="text-sm text-muted-foreground">No departments configured</p>}
            </div>
          </div>
        ) : (
          <div className="space-y-6 p-6 rounded-2xl bg-card/50 border border-border/50">
            <div className="space-y-3">
              <Label className="text-sm font-medium text-foreground">Available Departments</Label>
              <div className="grid grid-cols-2 gap-3">
                {AVAILABLE_DEPARTMENTS.map((dept) => (
                  <label key={dept.code} className="flex items-center space-x-3 cursor-pointer hover:bg-muted/50 p-3 rounded-xl border border-border/40 transition-colors">
                    <input
                      type="checkbox"
                      checked={editingDepartments.includes(dept.code)}
                      onChange={() => toggleDepartment(dept.code)}
                      className="rounded border-gray-300 h-4 w-4 text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-medium">{dept.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Custom Departments Section */}
            <div className="space-y-3 pt-4 border-t border-border/40">
              <Label className="text-sm font-medium text-foreground">Add Custom Department</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter department name"
                  value={customDepartmentName}
                  onChange={(e) => setCustomDepartmentName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      addCustomDepartment()
                    }
                  }}
                  className="h-11 rounded-xl bg-background/50"
                />
                <Button
                  onClick={addCustomDepartment}
                  className="h-11 rounded-xl gap-2 px-6"
                  type="button"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
              
              {/* Show custom departments that have been added */}
              {editingDepartments.filter(dept => !AVAILABLE_DEPARTMENTS.find(d => d.code === dept)).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {editingDepartments
                    .filter(dept => !AVAILABLE_DEPARTMENTS.find(d => d.code === dept))
                    .map((dept) => (
                      <Badge key={dept} variant="secondary" className="text-sm px-3 py-1.5 gap-2 rounded-lg">
                        {formatDepartmentName(dept)}
                        <button
                          onClick={() => removeCustomDepartment(dept)}
                          className="hover:text-destructive transition-colors"
                          type="button"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
