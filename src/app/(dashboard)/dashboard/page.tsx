'use client'

import { useMemo, useEffect } from 'react'
import { DashboardHeader } from '@/components/dashboard/header/dashboard-header'
import { RequestsTable } from '@/components/dashboard/table/requests-table'
import { useRequests } from '@/hooks/useRequests'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { useProfile } from '@/hooks/useProfile'
import { AlertCircle } from 'lucide-react'
import { formatDepartmentName } from '@/lib/constants/departments'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { useDashboardStore } from '@/providers/store-provider'
import type { ViewMode } from '@/components/dashboard/filters/view-mode-selector'
import type { StaffNoteWithGuest } from '@/lib/types/requests'
import { createClient } from '@/lib/supabase/client'
import { formatInHotelTimezone } from '@/lib/utils/timezone'

export default function DashboardPage() {
  const viewMode = useDashboardStore((state) => state.viewMode)
  const searchTerm = useDashboardStore((state) => state.searchTerm)
  const sortDirection = useDashboardStore((state) => state.sortDirection)
  const departmentFilter = useDashboardStore((state) => state.departmentFilter)
  const currentPage = useDashboardStore((state) => state.currentPage)
  
  const setViewMode = useDashboardStore((state) => state.setViewMode)
  const setSearchTerm = useDashboardStore((state) => state.setSearchTerm)
  const setSortDirection = useDashboardStore((state) => state.setSortDirection)
  const setDepartmentFilter = useDashboardStore((state) => state.setDepartmentFilter)
  const setCurrentPage = useDashboardStore((state) => state.setCurrentPage)

  const REQUESTS_PER_PAGE = 10
  
  // Legacy support for history mode
  const isHistoryMode = viewMode === 'history'

  const { hotel } = useHotelManagement()
  const { profile } = useProfile()

  // Determine if user can see all departments and has access to department filter:
  // - Owner role, OR
  // - Has 'front_desk' in their departments array (regardless of role)
  const hasFullAccess = useMemo(() => {
    if (!profile) return false
    return (
      profile.role === 'owner' ||
      (profile.department && Array.isArray(profile.department) && profile.department.includes('front_desk'))
    )
  }, [profile])
  
  // Fetch requests based on view mode (now includes recurring)
  const {
    data: requestsData,
    error,
    isLoading,
    updateRequest
  } = useRequests({
    status: undefined, // Fetch all statuses, filter client-side
    includeScheduled: true,
  })

  // Filter requests based on view mode and user's department access
  const currentRequests = useMemo(() => {
    if (!requestsData) return []
    
    return requestsData.filter(request => {
      // Filter by view mode
      if (viewMode === 'history') {
        // History mode: show completed/cancelled (not recurring)
        const matchesHistoryMode = (request.status === 'completed' || request.status === 'cancelled')
        if (!matchesHistoryMode) return false
      } else if (viewMode === 'active') {
        // Active mode: show pending/in-progress, exclude scheduled and recurring
        const isActive = (request.status === 'pending' || request.status === 'in_progress')
        if (!isActive) return false
      } else if (viewMode === 'scheduled') {
        // Scheduled mode: show only requests with status='scheduled'
        if (request.status !== 'scheduled') return false
      } else if (viewMode === 'recurring') {
        // Recurring mode: show tasks with status='recurring'
        if (request.status !== 'recurring') return false
      }

      // If user has full access, show all requests
      if (hasFullAccess) return true

      // Otherwise, only show requests from user's department
      return profile?.department.includes(request.department)
    })
  }, [requestsData, viewMode, hasFullAccess, profile?.department])

  // Filter and sort requests
  const filteredAndSortedRequests = useMemo(() => {
    const filtered = currentRequests.filter(request => {
      const searchLower = searchTerm.toLowerCase()
      const room = request.room_number || ''
      const guestName = request.guest_display_name || ''
      const department = request.department || ''

      const matchesSearch = (
        room.toLowerCase().includes(searchLower) ||
        request.note_content.toLowerCase().includes(searchLower) ||
        guestName.toLowerCase().includes(searchLower) ||
        department.toLowerCase().includes(searchLower)
      )

      const matchesDepartment = departmentFilter === 'all' ? true : request.department === departmentFilter

      return matchesSearch && matchesDepartment
    })

    filtered.sort((a, b) => {
      // In active mode (NOT history), pin high priority AND escalated tasks to the top (Priority Lane)
      if (!isHistoryMode) {
        const aIsEscalated = a.is_escalated === true
        const bIsEscalated = b.is_escalated === true
        const aIsHigh = a.priority === 'high'
        const bIsHigh = b.priority === 'high'
        
        // Escalated tasks first (in Priority Lane with orange accent)
        if (aIsEscalated && !bIsEscalated) return -1
        if (!aIsEscalated && bIsEscalated) return 1
        
        // Then high priority tasks (in Priority Lane with red accent)
        if (aIsHigh && !bIsHigh) return -1
        if (!aIsHigh && bIsHigh) return 1
      }

      // Then sort by time
      // In active mode: prioritize scheduled_for timestamps, then reactivated_on, then created_at
      // Determine time source for sorting
      let aTimeSource: string
      let bTimeSource: string
      
      if (isHistoryMode) {
        // For history mode: use the ACTUAL completion/cancellation time, not scheduled_for
        // This ensures requests sort by when they were actually completed/cancelled
        if (a.status === 'cancelled') {
          // Use cancelled_on as primary source, fallback to fulfilled_at/created_at
          aTimeSource = a.cancelled_on || a.fulfilled_at || a.created_at
        } else {
          // For completed requests, use fulfilled_at as primary
          aTimeSource = a.fulfilled_at || a.created_at
        }

        if (b.status === 'cancelled') {
          bTimeSource = b.cancelled_on || b.fulfilled_at || b.created_at
        } else {
          bTimeSource = b.fulfilled_at || b.created_at
        }
      } else {
        // For active/pending tasks, prioritize scheduled activation time, then manual reactivation, then creation time
        aTimeSource = a.scheduled_for || a.reactivated_on || a.created_at
        bTimeSource = b.scheduled_for || b.reactivated_on || b.created_at
      }

      const aTime = new Date(aTimeSource ?? a.created_at).getTime()
      const bTime = new Date(bTimeSource ?? b.created_at).getTime()
      return sortDirection === 'asc' ? aTime - bTime : bTime - aTime
    })

    return filtered
  }, [currentRequests, searchTerm, sortDirection, departmentFilter, isHistoryMode])

  // Forgotten task notifications are now handled by the Edge Function
  // which sends push notifications to mobile devices every 10 minutes
  // No need for client-side toast notifications that re-trigger on every mount

  const totalRequests = filteredAndSortedRequests.length
  const totalPages = totalRequests === 0 ? 1 : Math.ceil(totalRequests / REQUESTS_PER_PAGE)

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages, setCurrentPage])


  const paginatedRequests = useMemo(() => {
    if (totalRequests === 0) return []
    const startIndex = (currentPage - 1) * REQUESTS_PER_PAGE
    const slice = filteredAndSortedRequests.slice(startIndex, startIndex + REQUESTS_PER_PAGE)
    return slice.map(request => ({
      id: request.id,
      room: request.room_number || 'Unknown',
      title: request.note_content,
      status: request.status as 'pending' | 'completed' | 'cancelled',
      created_at: request.created_at,
      fulfilled_at: request.fulfilled_at,
      guest_name: request.guest_display_name || undefined,
      completedAt: request.fulfilled_at
        ? formatInHotelTimezone(request.fulfilled_at, hotel?.timezone || 'UTC')
        : undefined,
      department: request.department,
      created_by_name: request.created_by_name || undefined,
      priority: request.priority || undefined,
      fulfilled_by_name: request.fulfilled_by_name || undefined,
      edited_at: request.edited_at || undefined,
      edited_by_name: request.edited_by_name || undefined,
      fullRequest: request
    }))
  }, [filteredAndSortedRequests, currentPage, totalRequests, hotel?.timezone])

  const handleSort = () => {
    setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
  }

  // Simplified handlers using store actions which handle side effects like resetting page
  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode)
    // Default to ascending sort for Scheduled view (soonest first)
    // For others, default to descending (newest first)
    if (mode === 'scheduled') {
      setSortDirection('asc')
    } else {
      setSortDirection('desc')
    }
  }

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
  }

  const handleStatusUpdate = async (requestId: string, newStatus: string) => {
    try {
      const now = new Date().toISOString()
      
      const updates: Record<string, unknown> = {
        status: newStatus,
      }

      // Only update edited_* if NOT cancelling or completing
      if (newStatus !== 'cancelled' && newStatus !== 'completed') {
        updates.edited_at = now
        updates.edited_by_staff_id = profile?.id ?? null
        updates.edited_by_name = profile?.name ?? null
      }

      // Handle completion
      if (newStatus === 'completed') {
        updates.fulfilled_at = now
        updates.fulfilled_by_staff_id = profile?.id ?? null
        updates.fulfilled_by_name = profile?.name ?? null
        // Clear cancellation tracking
        updates.cancelled_on = null
        updates.cancelled_by_staff_id = null
        updates.cancelled_by_name = null
      }
      
      // Handle cancellation
      if (newStatus === 'cancelled') {
        // Don't touch fulfilled_* or edited_* fields for cancellation
        updates.cancelled_on = now
        updates.cancelled_by_staff_id = profile?.id ?? null
        updates.cancelled_by_name = profile?.name ?? null
        
        // Clear fulfillment info if it was previously completed
        updates.fulfilled_at = null
        updates.fulfilled_by_staff_id = null
        updates.fulfilled_by_name = null

        // Clear reactivation tracking when cancelling
        updates.reactivated_on = null
        updates.reactivated_by_staff_id = null
        updates.reactivated_by_name = null
        
        // If cancelling a recurring request, set is_active to false to hide it completely
        const request = requestsData?.find(r => r.id === requestId)
        if (request?.status === 'recurring') {
           updates.is_active = false
        }
      }

      await updateRequest(requestId, updates)
    } catch (error) {
      console.error('Failed to update request:', error)
    }
  }

  const handleReactivate = async (requestId: string) => {
    try {
      const now = new Date().toISOString()
      const updatedRequest = await updateRequest(requestId, { 
        status: 'pending',
        fulfilled_at: null,
        fulfilled_by_staff_id: null,
        fulfilled_by_name: null,
        reactivated_on: now,
        reactivated_by_staff_id: profile?.id ?? null,
        reactivated_by_name: profile?.name ?? null,
      }) as StaffNoteWithGuest | null

      // Send notification manually since it's a reactivation
      if (updatedRequest) {
        const supabase = createClient()
        await supabase.functions.invoke('send-new-request-notification', {
            body: {
                record: updatedRequest,
                type: 'new_request' // Treat reactivation as new request for notification purposes
            }
        })
      }
    } catch (error) {
      console.error('Failed to reactivate request:', error)
    }
  }

  const handleDepartmentFilterChange = (department: string) => {
    setDepartmentFilter(department)
  }

  const departmentOptions = useMemo(() => {
    const uniqueDepartments = new Set<string>()
    requestsData?.forEach((request) => {
      if (request.department) {
        uniqueDepartments.add(request.department)
      }
    })

    if (hotel?.departments) {
      hotel.departments.forEach((dept: string) => uniqueDepartments.add(dept))
    }

    return Array.from(uniqueDepartments)
      .sort()
      .map((dept) => ({ value: dept, label: formatDepartmentName(dept) }))
  }, [requestsData, hotel?.departments])

  // Fix infinite loop: Check if current filter is still valid when data changes
  useEffect(() => {
    if (departmentFilter === 'all') return
    
    const hasCurrentFilter = departmentOptions.some((option) => option.value === departmentFilter)
    if (!hasCurrentFilter) {
      setDepartmentFilter('all')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestsData, hotel?.departments, departmentFilter])

  if (isLoading) {
    return <LoadingSpinner text="Loading requests…" />
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-12rem)]">
        <div className="text-center space-y-4">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <p className="text-lg font-medium text-red-600">Failed to load requests</p>
          <p className="text-sm text-muted-foreground">Please try refreshing the page</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Dynamic Header with Controls */}
      <DashboardHeader
        viewMode={viewMode}
        searchTerm={searchTerm}
        onSearchChange={handleSearchChange}
        onViewModeChange={handleViewModeChange}
        departmentFilter={departmentFilter}
        onDepartmentFilterChange={handleDepartmentFilterChange}
        departmentOptions={departmentOptions}
        showDepartmentFilter={hasFullAccess}
      />

      {/* Flowing rows - remove card background/border */}
      <div className="space-y-3 sm:space-y-4">
        <RequestsTable
          requests={paginatedRequests}
          isHistoryMode={isHistoryMode}
          viewMode={viewMode}
          sortDirection={sortDirection}
          onSort={handleSort}
          onStatusUpdate={handleStatusUpdate}
          onReactivate={handleReactivate}
          currentPage={totalRequests === 0 ? 1 : currentPage}
          onPageChange={setCurrentPage}
          pageSize={REQUESTS_PER_PAGE}
          totalItems={totalRequests}
          hotelTimezone={hotel?.timezone || 'UTC'}
        />
      </div>
    </div>
  )
}
