'use client'

import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'

//Fetch data of the user from the database
const fetcher = async () => {
  const supabase = createClient()
  
  // Get current user 
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  
  // Get staff profile to check role and hotel_id
  const { data: staffProfile, error } = await supabase
    .from('hotel_staff')
    .select('*')
    .eq('user_id', user.id)
    .single()
  
  if (error) throw error
  if (!staffProfile) throw new Error('Staff profile not found')
  
  return {
    user,
    staffProfile,
    hotel_id: staffProfile.hotel_id
  }
}

export function useAuth() {
  const { data, error, isLoading } = useQuery({
    queryKey: ['auth-user'],
    queryFn: fetcher,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  })

  const isAdmin = data?.staffProfile?.role === 'admin'
  const isOwner = data?.staffProfile?.role === 'owner'
  const isAdminOrOwner = isAdmin || isOwner
  
  // Content managers: admin, owner, or front_desk staff
  const isContentManager = isAdminOrOwner || 
    (data?.staffProfile?.role === 'staff' && data?.staffProfile?.department?.includes('front_desk'))
  
  // GROUP A: Admin, Owner, or Staff with front_desk can see all departments
  // GROUP B: Staff without front_desk can only see their own departments
  const canViewAllDepartments = isAdmin || isOwner || 
    (data?.staffProfile?.role === 'staff' && data?.staffProfile?.department?.includes('front_desk'))

  const signOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
  }

  return {
    user: data?.user,
    staffProfile: data?.staffProfile,
    hotel_id: data?.hotel_id,
    isLoading,
    error,
    isAdmin,
    isOwner,
    isAdminOrOwner,
    isContentManager,
    canViewAllDepartments,
    signOut
  }
}