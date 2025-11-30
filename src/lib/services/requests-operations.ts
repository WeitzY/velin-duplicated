/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { StaffNoteWithGuest, CreateRequestData, StaffNoteUpdateInput } from '@/lib/types/requests'

// NOTE: This file uses 'as any' for Supabase calls because types.ts needs regeneration
// After running the SQL migration, regenerate types with:
// npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/lib/supabase/types.ts

export const createRequest = async (
  requestData: CreateRequestData,
  onOptimisticUpdate: (optimisticRequest: StaffNoteWithGuest) => void,
  onSuccess: (newRequest: StaffNoteWithGuest) => void,
  onError: () => void
) => {
  const supabase = createClient()
  
  try {
    // Get current user and hotel_id from staff profile
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')
    
    // Get hotel_id and name from the current user's staff profile
    const { data: staffProfile, error: profileError } = await (supabase as any)
      .from('hotel_staff')
      .select('hotel_id, name, id')
      .eq('user_id', user.id)
      .single()
    
    if (profileError || !staffProfile) throw new Error('Current user staff profile not found')
    const hotel_id = staffProfile.hotel_id as string

    // Create optimistic update object
    // Determine the status: 'scheduled' if this is a scheduled task, 'recurring' for recurring, else use provided status or 'pending'
    const taskStatus = requestData.isScheduled ? 'scheduled' : (requestData.status || 'pending')
    
    const optimisticRequest: unknown = {
      id: `temp-${Date.now()}`,
      hotel_id: hotel_id,
      note_content: requestData.description,
      department: requestData.department,
      priority: requestData.priority || 'normal',
      status: taskStatus,
      created_by_name: staffProfile.name,
      room_number: requestData.roomNumber,
      is_active: true,
      created_at: new Date().toISOString(),
      created_by_staff_id: staffProfile.id,
      fulfilled_at: null,
      guest_display_name: requestData.guestName || null,
      fulfilled_by_staff_id: null,
      fulfilled_by_name: null,
      edited_at: null,
      edited_by_staff_id: null,
      edited_by_name: null,
      // Scheduling fields (no more is_scheduled, status='scheduled' instead)
      scheduled_for: requestData.scheduledFor || null,
      // Recurring fields
      recurring_frequency: requestData.recurringFrequency || null,
      recurring_day: requestData.recurringDay || null,
      recurring_time: requestData.recurringTime || null,
      recurring_next_run: requestData.recurringNextRun || null,
      recurring_last_run: requestData.recurringLastRun || null,
    } as StaffNoteWithGuest
    
    // NOTE: fulfilled_* and edited_* fields are now managed by database triggers
    // These will be automatically set when the status is updated

    // Optimistically update the UI immediately
    onOptimisticUpdate(optimisticRequest as StaffNoteWithGuest)

    // Create the staff note/request
    // fulfilled_* and edited_* fields are automatically managed by database triggers
    type InsertData = {
      hotel_id: string
      note_content: string
      department: string
      priority: string
      status: string
      created_by_name: string
      room_number: string
      is_active: boolean
      created_by_staff_id: string
      guest_display_name: string | null
      scheduled_for: string | null
      recurring_frequency?: string
      recurring_day?: number | null
      recurring_time?: string | null
      recurring_next_run?: string
      recurring_last_run?: string | null
    }
    
    const insertData: InsertData = {
      hotel_id: hotel_id,
      note_content: requestData.description,
      department: requestData.department,
      priority: requestData.priority || 'normal',
      status: taskStatus, // Use the status we calculated above
      created_by_name: staffProfile.name as string,
      room_number: requestData.roomNumber,
      is_active: true,
      created_by_staff_id: staffProfile.id as string,
      guest_display_name: requestData.guestName || null,
      // Scheduling fields (no more is_scheduled boolean)
      scheduled_for: requestData.scheduledFor || null,
    }
    
    // Add recurring fields if this is a recurring task
    if (requestData.status === 'recurring') {
      insertData.recurring_frequency = requestData.recurringFrequency
      insertData.recurring_day = requestData.recurringDay
      insertData.recurring_time = requestData.recurringTime
      insertData.recurring_next_run = requestData.recurringNextRun
      insertData.recurring_last_run = requestData.recurringLastRun
    }
    
    const { data: newRequest, error: noteError } = await (supabase as any)
      .from('staff_notes')
      .insert(insertData)
      .select('*')
      .single()

    if (noteError) {
      // Revert optimistic update on error
      onError()
      throw noteError
    }

    // Replace optimistic update with real data
    onSuccess(newRequest as StaffNoteWithGuest)
    
    const guestNameSuffix = requestData.guestName ? ` for ${requestData.guestName}` : ''
    
    // Show appropriate success message based on task type
    if (requestData.isScheduled) {
      toast.success(`Scheduled task created for room ${requestData.roomNumber}${guestNameSuffix}`, {
        duration: 5000
      })
    } else if (requestData.status === 'recurring') {
      toast.success(`Recurring task created for room ${requestData.roomNumber}`)
    }
    
  } catch (error) {
    console.error('Error creating request:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    toast.error(`Failed to create request: ${errorMessage}`)
    throw error
  }
}

export const updateRequest = async (id: string, updates: StaffNoteUpdateInput, onSuccess: () => void) => {
  const supabase = createClient()
  
  try {
    const { data, error } = await (supabase as any)
      .from('staff_notes')
      .update(updates)
      .eq('id', id)
      .select()
    
    if (error) {
      console.error('Update error:', error)
      throw error
    }
    
    console.log('Update successful:', data)
    const statusText = updates.reactivated_on ? 'reactivated' :
                       updates.status === 'completed' ? 'completed' : 
                       updates.status === 'cancelled' ? 'cancelled' : 'updated'
    toast.success(`Request ${statusText}`)
    // Trigger revalidation
    onSuccess()
    return data && data[0] ? data[0] : null
  } catch (error) {
    console.error('Unexpected error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    toast.error(`Update failed: ${errorMessage}`)
    throw error
  }
}
