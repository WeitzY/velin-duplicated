'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { Database } from '@/lib/supabase/types'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

const fetcher = async () => {
  const supabase = createClient()
  
  // Get current user 
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  
  // RLS policies will automatically filter to only show staff from the same hotel
  const { data: staffMembers, error } = await supabase
    .from('hotel_staff')
    .select('*')
    .order('created_at', { ascending: false })
  
  if (error) throw error
  
  return staffMembers
}

export function useStaffManagement() {
  const [isCreating, setIsCreating] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const queryClient = useQueryClient()
  const queryKey = ['staff-management']

  const { data: staffMembers, error } = useQuery({
    queryKey,
    queryFn: fetcher,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  })

  const mutate = (data?: (HotelStaff & { email?: string })[]) => {
    if (data) {
      queryClient.setQueryData(queryKey, data)
    } else {
      queryClient.invalidateQueries({ queryKey })
    }
  }

  const createStaffMember = async (staffData: {
    email: string
    name: string
    role: string
    department: string[]
  }) => {
    setIsCreating(true)
    try {
      // Basic validation
      if (!staffData.email.includes('@') || staffData.email.length < 3) {
        throw new Error('Please enter a valid email address')
      }

      if (!staffData.name.trim()) {
        throw new Error('Please enter a name')
      }

      if (!staffData.department || staffData.department.length === 0) {
        throw new Error('Please select at least one department')
      }

      // Capitalize each word in the name
      const capitalizedName = staffData.name
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ')

      // Send invitation via API route
      const response = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: staffData.email,
          name: capitalizedName,
          role: staffData.role,
          department: staffData.department,
        }),
      })

      // Check if response is JSON before parsing
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server error: Invalid response format. Please check your environment variables.')
      }

      const data = await response.json()

      if (!response.ok) {
        // Show the actual error from the server
        const errorMessage = data.error || 'Failed to send invitation'
        
        if (data.details && process.env.NODE_ENV === 'development') {
          console.error('Invitation error details:', data.details)
        }
        
        throw new Error(errorMessage)
      }

      // Refresh the list
      mutate()
      
      toast.success(data.message || 'Invitation sent successfully')
      
      return data.staff
    } catch (error: unknown) {
      console.error('Error creating staff invitation:', error)
      const message = error instanceof Error ? error.message : 'Failed to send invitation'
      toast.error(message)
      throw error
    } finally {
      setIsCreating(false)
    }
  }

  const updateStaffMember = async (staffId: string, updates: {
    name?: string
    role?: string
    department?: string[]
  }) => {
    setIsUpdating(true)
    try {
      const supabase = createClient()
      
      // Ensure department is always an array if provided
      const updatesWithDept = updates.department 
        ? {
            ...updates,
            department: updates.department.length > 0 ? updates.department : ['front_desk']
          }
        : updates
      
      const { data: updatedStaff, error } = await supabase
        .from('hotel_staff')
        .update(updatesWithDept)
        .eq('id', staffId)
        .select()
        .single()
      
      if (error) throw error
      
      // Update local cache
      if (staffMembers) {
        mutate(
          staffMembers.map(staff => 
            staff.id === staffId ? updatedStaff : staff
          )
        )
      } else {
        mutate()
      }
      
      toast.success(`${updatedStaff.name}'s profile updated successfully`)
      return updatedStaff
    } catch (error) {
      console.error('Error updating staff member:', error)
      toast.error('Failed to update staff member - please try again')
      throw error
    } finally {
      setIsUpdating(false)
    }
  }

  const deleteStaffMember = async (
    staffId: string,
    options?: {
      suppressToast?: boolean
    }
  ) => {
    try {
      // Call API to delete both hotel_staff record and auth user
      const response = await fetch(`/api/staff/delete?id=${staffId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete staff member')
      }

      // Update local cache
      if (staffMembers) {
        mutate(staffMembers.filter(staff => staff.id !== staffId))
      } else {
        mutate()
      }
      
      if (!options?.suppressToast) {
        // Show appropriate messages
        if (data.warning) {
          toast.warning('Staff member removed - ' + data.warning)
        } else {
          toast.success('Staff member profile has been removed from this hotel and their account has been permanently deleted.')
        }
      }

      return data
    } catch (error) {
      console.error('Error deleting staff member:', error)
      toast.error('Failed to remove staff member', {
        description: error instanceof Error ? error.message : 'Please try again'
      })
      throw error
    }
  }

  const revokeStaffInvitation = async (staffId: string) => {
    const data = await deleteStaffMember(staffId, { suppressToast: true })

    if (data?.warning) {
      toast.warning('Invitation revoked with warnings: ' + data.warning)
    } else {
      toast.success('Invitation revoked - pending invite has been cancelled.')
    }
  }

  return {
    staffMembers,
    error,
    isLoading: !error && !staffMembers,
    isCreating,
    isUpdating,
    createStaffMember,
    updateStaffMember,
    deleteStaffMember,
    revokeStaffInvitation,
    mutate
  }
}
