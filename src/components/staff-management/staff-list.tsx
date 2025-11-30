'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Users, Plus, Loader2, User, Shield, Building, Calendar, Settings2 } from 'lucide-react'
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Database } from '@/lib/supabase/types'
import { useAuth } from '@/hooks/useAuth'
import { PaginationControls } from '@/components/ui/pagination-controls'
import { StaffTableRow } from './staff-table-row'
import { StaffMobileCard } from './staff-mobile-card'
import { useStaffActivationStatus } from '@/hooks/useStaffActivationStatus'
import { useMediaQuery } from '@/hooks/useMediaQuery'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

interface StaffListProps {
  staffMembers: (HotelStaff & { email?: string })[] | undefined
  isLoading: boolean
  onCreateStaff: () => void
  onEditStaff: (staff: HotelStaff) => void
  onDeleteStaff: (staff: HotelStaff) => void
  onRevokeInvite: (staff: HotelStaff) => Promise<void>
  hotelTimezone: string
  canManage?: boolean
}

export function StaffList({
  staffMembers,
  isLoading,
  onCreateStaff,
  onEditStaff,
  onDeleteStaff,
  onRevokeInvite,
  hotelTimezone,
  canManage = true
}: StaffListProps) {
  const { user } = useAuth()
  const demoUserId = process.env.NEXT_PUBLIC_DEMO_USER_ID
  const isDemoUser = (user?.email === 'resume@test.com') || Boolean(demoUserId && user?.id === demoUserId)
  const members = useMemo(() => staffMembers ?? [], [staffMembers])
  const [currentPage, setCurrentPage] = useState(1)
  const STAFF_PER_PAGE = 8
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  // Fetch activation statuses for all staff members
  const { statuses, canViewStatus, isLoading: statusesLoading } = useStaffActivationStatus()

  useEffect(() => {
    setCurrentPage(1)
  }, [members.length])

  const totalPages = members.length === 0 ? 1 : Math.ceil(members.length / STAFF_PER_PAGE)

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedMembers = useMemo(() => {
    if (members.length === 0) return []
    const startIndex = (currentPage - 1) * STAFF_PER_PAGE
    return members.slice(startIndex, startIndex + STAFF_PER_PAGE)
  }, [members, currentPage])

  if (isLoading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading staff members…</p>
        </div>
      </div>
    )
  }

  if (members?.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">No staff members</h3>
        <p className="text-muted-foreground mb-6">
          {canManage ? 'Get started by adding your first staff member' : 'No staff members have been added yet'}
        </p>
        {canManage && (
          <Button
            onClick={onCreateStaff}
            className="h-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add First Staff Member
          </Button>
        )}
      </div>
    )
  }

  const visibleMembers = paginatedMembers

  return (
    <div className="space-y-4">
      {!isDesktop ? (
        <div className="grid gap-3">
          {visibleMembers.map((staff) => {
            const statusRecord = staff.user_id ? statuses[staff.user_id] : undefined
            // If user can't view status (non-admin), assume everyone is activated
            const isActivated = (() => {
              if (!canViewStatus) return true
              if (!staff.user_id) return false
              if (statusRecord !== undefined) return statusRecord.isActivated
              return statusesLoading ? true : false
            })()

            return (
              <StaffMobileCard
                key={staff.id}
                staff={staff}
                onEdit={onEditStaff}
                onDelete={onDeleteStaff}
                isDemoUser={isDemoUser}
                isActivated={isActivated}
                onRevokeInvite={onRevokeInvite}
                hotelTimezone={hotelTimezone}
                canManage={canManage}
              />
            )
          })}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="border-b border-border/40 hover:bg-transparent">
                <TableHead className="font-semibold w-[250px]">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Member
                  </div>
                </TableHead>
                <TableHead className="font-semibold w-[180px]">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Role
                  </div>
                </TableHead>
                <TableHead className="font-semibold w-[200px]">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    Department
                  </div>
                </TableHead>
                <TableHead className="font-semibold hidden md:table-cell text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Calendar className="h-4 w-4" />
                    Joined
                  </div>
                </TableHead>
                {canManage && (
                  <TableHead className="w-20 text-right font-semibold">
                    <div className="flex items-center justify-end gap-2">
                      <Settings2 className="h-4 w-4" />
                      Actions
                    </div>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleMembers.map((staff) => {
                const statusRecord = staff.user_id ? statuses[staff.user_id] : undefined
                // If user can't view status (non-admin), assume everyone is activated
                const isActivated = (() => {
                  if (!canViewStatus) return true
                  if (!staff.user_id) return false
                  if (statusRecord !== undefined) return statusRecord.isActivated
                  return statusesLoading ? true : false
                })()

                return (
                  <StaffTableRow
                    key={staff.id}
                    staff={staff}
                    onEdit={onEditStaff}
                    onDelete={onDeleteStaff}
                    isDemoUser={isDemoUser}
                    isActivated={isActivated}
                    onRevokeInvite={onRevokeInvite}
                    hotelTimezone={hotelTimezone}
                    canManage={canManage}
                  />
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <PaginationControls
        currentPage={members.length === 0 ? 1 : currentPage}
        totalPages={totalPages}
        totalItems={members.length}
        onPageChange={setCurrentPage}
        pageSize={STAFF_PER_PAGE}
        className="px-1"
      />
    </div>
  )
}
