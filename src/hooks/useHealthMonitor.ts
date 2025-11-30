'use client'

import { useState, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { SystemHealth } from '@/lib/types/health'

const HEALTH_CHECK_INTERVAL = 60000 // 60 seconds (1 minute)

async function healthFetcher({ queryKey }: { queryKey: string[] }): Promise<SystemHealth> {
  const [url] = queryKey
  if (!url) throw new Error('Missing URL')
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`Health check failed: ${response.statusText}`)
  }

  return response.json()
}

export function useHealthMonitor() {
  const [lastSuccessfulCheck, setLastSuccessfulCheck] = useState<SystemHealth | null>(null)
  const queryClient = useQueryClient()
  // We use useMemo so the array reference stays stable for useCallback dependencies
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const queryKey = ['/api/health']

  const {
    data: healthData,
    error,
    isLoading,
  } = useQuery({
    queryKey,
    queryFn: ({ queryKey }) => healthFetcher({ queryKey }),
    refetchInterval: HEALTH_CHECK_INTERVAL,
    refetchOnWindowFocus: false, // Don't refresh on focus to avoid unnecessary checks
    refetchOnReconnect: false, // Don't refresh on reconnect
    staleTime: 10000, // Prevent duplicate requests within 10 seconds
    placeholderData: (previousData) => previousData, // Keep previous data while fetching new data
  })
  
  // Effect to update last successful check
  if (healthData && healthData !== lastSuccessfulCheck) {
    setLastSuccessfulCheck(healthData)
  }

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey })
  }, [queryClient, queryKey])

  // Use the latest successful check if current check fails
  const currentHealth = healthData || lastSuccessfulCheck

  return {
    health: currentHealth,
    error,
    isLoading: isLoading && !currentHealth, // Don't show loading if we have cached data
    refresh,
    isStale: !healthData && !!lastSuccessfulCheck, // True if showing old data due to error
  }
}
