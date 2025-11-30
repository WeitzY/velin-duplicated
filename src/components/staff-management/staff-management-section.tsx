'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import { StaffList } from './staff-list'
import type { Database } from '@/lib/supabase/types'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { formatDepartmentName } from '@/lib/constants/departments'
import { Input } from '@/components/ui/input'
import { DepartmentFilter } from '@/components/dashboard/filters/department-filter'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

interface StaffManagementSectionProps {
  staffMembers: (HotelStaff & { email?: string })[] | undefined
  isLoading: boolean
  onCreateStaff: () => void
  onEditStaff: (staff: HotelStaff) => void
  onDeleteStaff: (staff: HotelStaff) => void
  onRevokeInvite: (staff: HotelStaff) => Promise<void>
  canManage?: boolean
}

export function StaffManagementSection({
  staffMembers,
  isLoading,
  onCreateStaff,
  onEditStaff,
  onDeleteStaff,
  onRevokeInvite,
  canManage = true
}: StaffManagementSectionProps) {
  const { hotel } = useHotelManagement()
  const [departmentFilter, setDepartmentFilter] = useState<string | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const filtered = useMemo(() => {
    const list = staffMembers || []
    
    // Filter by department
    let departmentFiltered = list
    if (departmentFilter !== 'all') {
      departmentFiltered = list.filter((s) => {
        const depts = s.department
        return Array.isArray(depts) && depts.includes(departmentFilter)
      })
    }

    // Filter by search query
    if (searchQuery) {
      return departmentFiltered.filter((s) => {
        const searchLower = searchQuery.toLowerCase()
        return (
          s.name?.toLowerCase().includes(searchLower) ||
          s.email?.toLowerCase().includes(searchLower) ||
          s.role?.toLowerCase().includes(searchLower)
        )
      })
    }

    return departmentFiltered
  }, [staffMembers, departmentFilter, searchQuery])

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col gap-2 sm:gap-3 md:flex-row md:flex-wrap md:items-center">
        {/* Search Bar */}
        <div className="w-full md:flex-1 md:min-w-[200px] lg:min-w-[240px]">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search staff by name, email, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 sm:h-11 pl-10 rounded-xl bg-background border-border/50 shadow-sm w-full text-sm sm:text-base"
            />
          </div>
        </div>

        {/* Department Filter */}
        <div className="w-full md:w-48 flex-shrink-0">
          <DepartmentFilter
            value={departmentFilter === 'all' ? 'all' : departmentFilter}
            onChange={(v) => setDepartmentFilter(v as typeof departmentFilter)}
            options={hotel?.departments?.map((dept) => ({
              value: dept,
              label: formatDepartmentName(dept)
            })) || []}
            icon={<SlidersHorizontal className="h-4 w-4 text-muted-foreground" />}
            placeholderText="Departments"
            emptyStateText="No departments"
            className="w-full md:w-48"
          />
        </div>
        
        {/* Add Staff Button - Only show for admins/owners */}
        {canManage && (
          <div className="w-full md:w-auto flex-shrink-0">
            <Button
              onClick={onCreateStaff}
              aria-label="Add staff member"
              className="h-10 sm:h-11 w-full md:w-auto rounded-xl bg-primary font-semibold hover:bg-primary/90 px-4 sm:px-6 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
              Add Staff
            </Button>
          </div>
        )}
      </div>

      {/* Staff List */}
      <StaffList
        staffMembers={filtered}
        isLoading={isLoading}
        onCreateStaff={onCreateStaff}
        onEditStaff={onEditStaff}
        onDeleteStaff={onDeleteStaff}
        onRevokeInvite={onRevokeInvite}
        hotelTimezone={hotel?.timezone || 'UTC'}
        canManage={canManage}
      />
    </div>
  )
}