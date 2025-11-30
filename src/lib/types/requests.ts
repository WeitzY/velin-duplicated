import type { Database } from '@/lib/supabase/types'

export type StaffNote = Database['public']['Tables']['staff_notes']['Row'] & {
  is_escalated?: boolean
  escalated_at?: string | null
  escalated_by_staff_id?: string | null
  escalated_by_name?: string | null
}

export type StaffNoteWithGuest = StaffNote

export type StaffNoteUpdateInput = Partial<StaffNote> & {
  fulfilled_by_staff_id?: string | null
  fulfilled_by_name?: string | null
}

export interface UseRequestsOptions {
  status?: string
  department?: string
  includeScheduled?: boolean // Whether to include scheduled tasks in results
}

export interface CreateRequestData {
  guestName?: string | null
  roomNumber: string
  department: string
  description: string
  priority?: string
  status?: string // For recurring tasks: 'recurring'
  // Scheduling fields
  // Note: isScheduled is a UI flag that translates to status='scheduled' in the database
  // When isScheduled=true, the request is created with status='scheduled' and scheduled_for timestamp
  // When scheduled_for time arrives, status changes to 'pending', scheduled_for is copied to reactivated_on, and notification is sent
  isScheduled?: boolean
  scheduledFor?: string // ISO string (UTC time)
  // Recurring fields
  recurringFrequency?: string // 'daily', 'weekly', 'biweekly', 'monthly'
  recurringDay?: number | null // 0-6 for weekly, 1-31 for monthly
  recurringTime?: string // TIME in HH:MM:SS format (for recurring tasks)
  recurringNextRun?: string // ISO string (local time)
  recurringLastRun?: string | null // ISO string (local time)
}
