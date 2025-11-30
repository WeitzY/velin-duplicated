import { createClient } from '@/lib/supabase/client'
import type { StaffNoteWithGuest } from '@/lib/types/requests'

export const requestsFetcher = async (url: string): Promise<StaffNoteWithGuest[]> => {
  const supabase = createClient()
  
  // Get current user and hotel_id from staff profile
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  
  // Get hotel_id and user permissions from the current user's staff profile
  const { data: staffProfile, error: profileError } = await supabase
    .from('hotel_staff')
    .select('hotel_id, role, department')
    .eq('user_id', user.id)
    .single()
  
  if (profileError || !staffProfile) throw new Error('Current user staff profile not found')
  const hotel_id = staffProfile.hotel_id
  
  // Determine if user can see all departments:
  // - Owner role, OR
  // - Has 'front_desk' in their departments array (regardless of role)
  const canViewAllDepartments = 
    staffProfile.role === 'owner' || 
    (staffProfile.department && Array.isArray(staffProfile.department) && staffProfile.department.includes('front_desk'))
  
  // Parse filters from URL (status intentionally ignored to show all)
  const urlObj = new URL(url, 'http://localhost')
  const department = urlObj.searchParams.get('department')
  const includeScheduledParam = urlObj.searchParams.get('includeScheduled')
  const statusFilter = urlObj.searchParams.get('status') || 'all'
  const includeScheduled = includeScheduledParam !== 'false'
  const nowIso = new Date().toISOString()
  
  let query = supabase
    .from('staff_notes')
    .select('*')
    .eq('hotel_id', hotel_id)
    .eq('is_active', true)
  
  // Apply scheduling filter (exclude status='scheduled' unless includeScheduled is true)
  // Note: We no longer use is_scheduled column, status='scheduled' is the indicator

  // Apply status filter when provided
  if (statusFilter === 'pending') {
    query = query.in('status', ['pending', 'in_progress'])
  } else if (statusFilter === 'completed') {
    query = query.eq('status', 'completed')
  } else if (statusFilter === 'cancelled') {
    query = query.eq('status', 'cancelled')
  } else if (!includeScheduled) {
    // If not including scheduled, exclude status='scheduled'
    query = query.neq('status', 'scheduled')
  }

  query = query.order('created_at', { ascending: false })
  
  // Apply department filter based on user group
  if (department && department !== 'all') {
    // User explicitly selected a department filter
    query = query.eq('department', department)
  } else if (!canViewAllDepartments && staffProfile.department && staffProfile.department.length > 0) {
    query = query.in('department', staffProfile.department)
  }
  
  const { data, error } = await query
  
  if (error) throw error
  
  let notes = (data ?? []) as StaffNoteWithGuest[]

  // Find scheduled tasks where the scheduled time has arrived (status='scheduled' and scheduled_for <= now)
  const dueScheduledNotes = notes.filter(note => 
    note.status === 'scheduled' && 
    note.scheduled_for && 
    note.scheduled_for <= nowIso
  )

  if (dueScheduledNotes.length > 0) {
    // Activate each scheduled task: change status to 'pending', copy scheduled_for to reactivated_on
    // We update them individually to properly copy scheduled_for to reactivated_on
    const updatedNotes: StaffNoteWithGuest[] = []
    
    for (const dueNote of dueScheduledNotes) {
      const { data: updatedNote, error: updateError } = await supabase
      .from('staff_notes')
      .update({
          status: 'pending',
          reactivated_on: dueNote.scheduled_for, // Copy scheduled_for to reactivated_on for sorting
      })
        .eq('id', dueNote.id)
      .select('*')
        .single()

      if (!updateError && updatedNote) {
        updatedNotes.push(updatedNote as StaffNoteWithGuest)
      }
    }

    if (updatedNotes.length > 0) {
      const updatedMap = new Map(
        updatedNotes.map((note) => [note.id, note])
      )
      notes = notes.map(note => updatedMap.get(note.id) ?? note)
      
      // Send notifications for activated scheduled tasks
      const createClient = await import('@/lib/supabase/client')
      const notificationClient = createClient.createClient()
      
      for (const activatedNote of updatedNotes) {
        try {
          await notificationClient.functions.invoke('send-new-request-notification', {
            body: {
              record: activatedNote,
              type: 'new_request'
            }
          })
        } catch (notifError) {
          console.warn('Failed to send notification for activated scheduled task:', notifError)
        }
      }
    } else {
      // Fallback: update locally if DB updates failed
      const dueIds = dueScheduledNotes.map(note => note.id)
      notes = notes.map(note =>
        dueIds.includes(note.id)
          ? {
              ...note,
              status: 'pending' as const,
            }
          : note
      )
    }
  }

  return notes
}
