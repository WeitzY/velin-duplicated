'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'

type ActivationStatuses = Record<string, {
  lastSignIn: string | null
  emailConfirmed: string | null
  isActivated: boolean
}>

type FetcherResult = { 
  statuses: ActivationStatuses
  canViewStatus: boolean 
}

const fetcher = async (): Promise<FetcherResult> => {
  const response = await fetch('/api/staff/status')
  
  // If user doesn't have permission (non-admin), treat everyone as activated
  if (response.status === 403) {
    return { statuses: {}, canViewStatus: false }
  }
  
  if (!response.ok) {
    throw new Error('Failed to fetch staff activation statuses')
  }
  
  const data = await response.json()
  return { statuses: data.statuses || {}, canViewStatus: true }
}

export function useStaffActivationStatus() {
  const queryClient = useQueryClient()
  const queryKey = ['activation-status']

  const { data, error } = useQuery({
    queryKey,
    queryFn: fetcher,
    refetchOnWindowFocus: false,
    refetchInterval: 60000, // Refresh every minute
  })

  const mutate = () => {
    queryClient.invalidateQueries({ queryKey })
  }

  // If user can't view status (non-admin), don't show activation warnings
  const canViewStatus = data?.canViewStatus ?? true

  return {
    statuses: data?.statuses || {},
    canViewStatus,
    error,
    isLoading: !error && !data,
    mutate
  }
}
