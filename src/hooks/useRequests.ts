'use client'

import { useState, useRef } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { requestsFetcher } from '@/lib/services/requests-fetcher'
import { createRequest as createRequestService, updateRequest as updateRequestService } from '@/lib/services/requests-operations'
import { useRequestsRealtime } from './useRequestsRealtime'
import type { UseRequestsOptions, CreateRequestData, StaffNoteUpdateInput, StaffNoteWithGuest } from '@/lib/types/requests'

export function useRequests(options: UseRequestsOptions = {}) {
  const queryClient = useQueryClient()
  
  // State to track if current user is creating a request (to avoid duplicate toasts)
  const [isCreatingRequest, setIsCreatingRequest] = useState(false)
  const isCreatingRequestRef = useRef(false)
  // Use a ref to store the mutate function to avoid dependency issues
  const mutateRef = useRef<(() => void) | null>(null)
  
  // Build the URL/Key for caching based on filters
  const queryKey = ['staff-notes', {
    status: options.status || 'all',
    department: options.department || 'all',
    includeScheduled: options.includeScheduled ? 'true' : 'false',
  }]
  
  const {
    data: initialData,
    error,
    isLoading,
  } = useQuery({
    queryKey,
    queryFn: () => requestsFetcher(
      `/api/staff-notes?${new URLSearchParams({
        status: options.status || 'all',
        department: options.department || 'all',
        includeScheduled: options.includeScheduled ? 'true' : 'false',
      }).toString()}`
    ),
    refetchInterval: 30000, // Refresh every 30 seconds as fallback
    refetchOnWindowFocus: true,
  })
  
  const mutate = (data?: StaffNoteWithGuest[]) => {
    if (data) {
        queryClient.setQueryData(queryKey, data)
    } else {
        queryClient.invalidateQueries({ queryKey })
    }
  }
  
  // Store mutate function in ref
  mutateRef.current = () => queryClient.invalidateQueries({ queryKey })
  
  // Update isCreatingRequestRef whenever state changes
  isCreatingRequestRef.current = isCreatingRequest
  
  // Set up real-time subscription
  const { realtimeData, isConnected } = useRequestsRealtime(
    () => {}, // Legacy callback, unused
    mutateRef,
    isCreatingRequestRef
  )
  
  // Combine initial data with real-time updates
  const data = initialData || realtimeData

  // Function to create a new request
  const createRequestMutation = useMutation({
    mutationFn: async (requestData: CreateRequestData) => {
        setIsCreatingRequest(true)
        // We wrap the existing service in a promise that matches the MutationFn signature
        return new Promise<StaffNoteWithGuest>((resolve, reject) => {
             createRequestService(
                requestData,
                (optimisticRequest) => {
                  // Optimistic Update
                  queryClient.setQueryData(queryKey, (old: StaffNoteWithGuest[] | undefined) => {
                      return [optimisticRequest, ...(old || [])]
                  })
                },
                (newRequest) => {
                  // Success
                  resolve(newRequest)
                  // Fixup the optimistic update with real ID
                  queryClient.setQueryData(queryKey, (old: StaffNoteWithGuest[] | undefined) => {
                       const filtered = old?.filter(item => !item.id.startsWith('temp-')) || []
                       return [newRequest, ...filtered]
                  })
                },
                () => { // On error logic from createRequestService calls this with no args, but we need to reject
                   reject(new Error('Failed to create request'))
                   queryClient.invalidateQueries({ queryKey })
                }
             )
        })
    },
    onSettled: () => {
        setTimeout(() => setIsCreatingRequest(false), 1000)
    }
  })

  const createRequest = async (data: CreateRequestData) => {
      return createRequestMutation.mutateAsync(data)
  }

  // Function to update a request status
  const updateRequestMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string, updates: StaffNoteUpdateInput }) => {
         return updateRequestService(id, updates, () => {})
    },
    onMutate: async ({ id, updates }) => {
        await queryClient.cancelQueries({ queryKey })
        const previousData = queryClient.getQueryData<StaffNoteWithGuest[]>(queryKey)

        if (previousData) {
            queryClient.setQueryData(queryKey, previousData.map(item => 
                item.id === id ? { ...item, ...updates } : item
            ))
        }
        
        return { previousData }
    },
    onError: (err, newTodo, context) => {
        if (context?.previousData) {
            queryClient.setQueryData(queryKey, context.previousData)
        }
    },
    onSettled: () => {
        queryClient.invalidateQueries({ queryKey })
    }
  })

  const updateRequest = async (id: string, updates: StaffNoteUpdateInput) => {
    return updateRequestMutation.mutateAsync({ id, updates })
  }
  
  return {
    data,
    error,
    isLoading,
    isConnected,
    realtimeData,
    mutate,
    updateRequest,
    createRequest,
  }
}
