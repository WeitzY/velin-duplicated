import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { toast } from 'sonner'
import type { StaffNote, StaffNoteWithGuest } from '@/lib/types/requests'

export function useRequestsRealtime(
  onRealtimeUpdate: (data: StaffNoteWithGuest[]) => void,
  mutateRef: React.MutableRefObject<(() => void) | null>,
  isCreatingRequestRef: React.MutableRefObject<boolean>
) {
  const [realtimeData, setRealtimeData] = useState<StaffNoteWithGuest[]>([])
  const [isConnected, setIsConnected] = useState(false)

  // Set up real-time subscription
  useEffect(() => {
    const supabase = createClient()

    let didSubscribe = false
    let channel: ReturnType<typeof supabase.channel> | null = null
    
    const setupRealtime = async () => {
      try {
        // Get user's hotel_id from staff profile
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: staffProfile } = await supabase
          .from('hotel_staff')
          .select('hotel_id, department, id')
          .eq('user_id', user.id)
          .single()

        if (!staffProfile?.hotel_id) return

        const hotel_id = staffProfile.hotel_id
        const currentStaffId = staffProfile.id
        const userDepartments = Array.isArray(staffProfile.department) ? staffProfile.department : []
        
        // Check if user is front desk (should see all notifications)
        const isFrontDesk = userDepartments.includes('front_desk')

        const channelName = `staff_notes:${hotel_id}`
        
        // Cleanup existing subscription if any
        if (channel) {
          await supabase.removeChannel(channel)
        }

        // GLOBAL GUARD: Check if we already have an active subscription for this channel
        // to prevent duplicate subscriptions in React Strict Mode / HMR
        const existingChannels = supabase.getChannels()
        const isAlreadySubscribed = existingChannels.some(ch => ch.topic === `realtime:${channelName}`)
        
        if (isAlreadySubscribed) {
          console.log(`[Realtime] Already subscribed to ${channelName}, skipping setup`)
          // We still want to mark as connected for the UI
          setIsConnected(true)
          return
        }

        // Create new channel only if it doesn't exist
        channel = supabase
          .channel(channelName)
          // INSERT
          .on('postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'staff_notes',
              filter: `hotel_id=eq.${hotel_id}`,
            },
            async (payload: RealtimePostgresChangesPayload<StaffNote>) => {
              
              // Fetch the new record
              const { data: newRecord } = await supabase
                .from('staff_notes')
                .select('*')
                .eq('id', (payload.new as StaffNote).id)
                .single()
              
              if (newRecord && newRecord.is_active) {
                setRealtimeData(prev => [newRecord as StaffNoteWithGuest, ...prev])
                
                // Only show toast if:
                // 1. We are not the one creating the request (isCreatingRequestRef)
                // 2. It is NOT a recurring task definition (status !== 'recurring')
                // 3. It is NOT a future scheduled task (status !== 'scheduled')
                // 4. The task is relevant to the user (department match or front desk)
                // 5. It's NOT a system-generated task from a recurring task the user created
                //    (when edge function creates child task, it copies created_by_staff_id from parent)
                const isRelevant = isFrontDesk || (newRecord.department && userDepartments.includes(newRecord.department))
                
                // Skip toast if this is a child task from the user's own recurring task
                // (created_by_staff_id matches but user is not in that department and didn't just create it)
                const isOwnRecurringChild = 
                  newRecord.created_by_staff_id === currentStaffId && 
                  !isCreatingRequestRef.current &&
                  !userDepartments.includes(newRecord.department || '')

                if (!isCreatingRequestRef.current && 
                    newRecord.status !== 'recurring' && 
                    newRecord.status !== 'scheduled' &&
                    isRelevant &&
                    !isOwnRecurringChild) {
                  
                  const roomText = newRecord.room_number ? `Room ${newRecord.room_number}` : 'Reception'
                  toast.success(`New request for ${roomText}: ${newRecord.note_content}`, {
                    id: `new-req-${newRecord.id}`, // Prevent duplicate toasts
                    duration: 5000,
                  })
                }
              }
              
              // Also trigger SWR revalidation
              mutateRef.current?.()
            }
          )
          // UPDATE
          .on('postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'staff_notes',
              filter: `hotel_id=eq.${hotel_id}`,
            },
            (payload: RealtimePostgresChangesPayload<StaffNote>) => {
              // Update local state
              setRealtimeData(prev => 
                prev.map(item => 
                  item.id === (payload.new as StaffNote).id 
                    ? { ...item, ...payload.new as StaffNote } 
                    : item
                )
              )
              
              // Trigger SWR revalidation to ensure consistency
              mutateRef.current?.()
            }
          )
          // DELETE
          .on('postgres_changes',
            {
              event: 'DELETE',
              schema: 'public',
              table: 'staff_notes',
              filter: `hotel_id=eq.${hotel_id}`,
            },
            (payload: RealtimePostgresChangesPayload<StaffNote>) => {
              setRealtimeData(prev => 
                prev.filter(item => item.id !== (payload.old as StaffNote).id)
              )
              
              // Trigger SWR revalidation
              mutateRef.current?.()
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              didSubscribe = true
              setIsConnected(true)
            } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
              setIsConnected(false)
            }
          })

      } catch (error) {
        console.error('[Realtime] Setup failed:', error)
        setIsConnected(false)
      }
    }

    setupRealtime()

    return () => {
      if (didSubscribe && channel) {
        supabase.removeChannel(channel)
      }
    }
  }, [mutateRef, isCreatingRequestRef]) // Removed dependencies that might cause re-subscription

  return { realtimeData, isConnected }
}
