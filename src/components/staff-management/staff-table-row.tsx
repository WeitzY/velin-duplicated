'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { MoreHorizontal, AlertTriangle, Loader2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { TableCell, TableRow } from '@/components/ui/table'
import { formatDepartmentName } from '@/lib/constants/departments'
import { getRoleDisplayName } from '@/lib/constants/roles'
import { StaffPasswordResetDialog } from './staff-password-reset-dialog'
import { StaffDeleteDialog } from './staff-delete-dialog'
import type { Database } from '@/lib/supabase/types'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { formatDateInHotelTimezone } from '@/lib/utils/timezone'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

interface StaffTableRowProps {
  staff: HotelStaff & { email?: string }
  onEdit: (staff: HotelStaff) => void
  onDelete: (staff: HotelStaff) => void
  isDemoUser: boolean
  isActivated: boolean
  onRevokeInvite: (staff: HotelStaff) => Promise<void>
  hotelTimezone: string
  canManage?: boolean
}

// Helper to get initials
const getInitials = (name?: string) => {
  if (!name) return '?'
  return name.charAt(0).toUpperCase()
}

// Helper for role text style with distinct colors for owner and admin
const getRoleTextStyle = (role: string) => {
  switch (role) {
    case 'owner':
      return 'text-amber-600 dark:text-amber-400 font-semibold'
    case 'admin':
      return 'text-indigo-600 dark:text-indigo-400 font-semibold'
    case 'general_manager':
      return 'text-emerald-600 dark:text-emerald-400 font-semibold'
    case 'head_of_department':
      return 'text-cyan-600 dark:text-cyan-400 font-medium'
    default:
      return 'text-sm font-semibold'
  }
}

export function StaffTableRow({
  staff,
  onEdit,
  onDelete,
  isDemoUser,
  isActivated,
  onRevokeInvite,
  hotelTimezone,
  canManage = true,
}: StaffTableRowProps) {
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isRevoking, setIsRevoking] = useState(false)

  const handleRevokeInvite = async () => {
    if (isRevoking) return
    try {
      setIsRevoking(true)
      await onRevokeInvite(staff)
    } catch (error) {
      console.error('Failed to revoke invitation:', error)
    } finally {
      setIsRevoking(false)
    }
  }

  return (
    <>
      <TableRow className="hover:bg-muted/50 border-b border-border/40">
        {/* Avatar + Name + Email */}
        <TableCell className="py-4 min-w-[250px]">
          <div className="flex items-center gap-4">
            <Avatar className="h-10 w-10 border border-border/50">
              <AvatarFallback className="bg-primary/10 text-primary font-medium">
                {getInitials(staff.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="font-medium text-foreground">{staff.name || 'Unknown'}</span>
              <span className="text-sm text-muted-foreground">{staff.email || 'No email'}</span>
            </div>
          </div>
        </TableCell>

        {/* Role */}
        <TableCell className="py-4 w-[180px]">
          <span className={`text-sm font-medium ${getRoleTextStyle(staff.role || 'staff')}`}>
            {getRoleDisplayName(staff.role || 'staff')}
          </span>
        </TableCell>

        {/* Department */}
        <TableCell className="py-4 w-[200px]">
          <span className="text-sm font-medium">
            {Array.isArray(staff.department)
              ? staff.department.map(dept => formatDepartmentName(dept)).join(' • ')
              : formatDepartmentName(staff.department || 'Unknown')}
          </span>
        </TableCell>

        {/* Member Since */}
        <TableCell className="text-muted-foreground hidden md:table-cell text-right">
          <span>{formatDateInHotelTimezone(staff.created_at, hotelTimezone)}</span>
        </TableCell>

        {/* Status / Actions - Only show for admins/owners */}
        {canManage && (
          <TableCell className="pr-6 text-right">
            {!isActivated ? (
              <HoverCard openDelay={120}>
                <HoverCardTrigger asChild>
                  <div className="flex items-center justify-end gap-2 cursor-help">
                    <span className="text-sm font-medium text-amber-600 dark:text-amber-500">Pending</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-500">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                  </div>
                </HoverCardTrigger>
                <HoverCardContent sideOffset={12} className="w-72 rounded-xl border border-amber-200 bg-background/95 px-4 py-3 text-xs shadow-lg backdrop-blur">
                  <p className="font-semibold text-amber-600 text-center">Activation Pending</p>
                  <p className="mt-1 text-sm text-center text-muted-foreground">
                    This user hasn&apos;t set up their password yet.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 w-full border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/20"
                    onClick={handleRevokeInvite}
                    disabled={isRevoking || isDemoUser || staff.role === 'owner'}
                  >
                    {isRevoking ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Revoking…
                      </>
                    ) : (
                      'Revoke Invitation'
                    )}
                  </Button>
                </HoverCardContent>
              </HoverCard>
            ) : (
              <div className="flex items-center justify-end">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
                      aria-label="Staff actions"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40 rounded-xl">
                    <DropdownMenuItem
                      onClick={() => onEdit(staff)}
                      disabled={isDemoUser || staff.role === 'owner'}
                      className="cursor-pointer"
                    >
                      Edit Details
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setIsResetDialogOpen(true)}
                      disabled={isDemoUser || staff.role === 'owner' || !staff.email}
                      className="cursor-pointer"
                    >
                      Reset Password
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setIsDeleteDialogOpen(true)}
                      className="text-destructive cursor-pointer focus:text-destructive"
                      disabled={isDemoUser || staff.role === 'owner'}
                    >
                      Remove Staff
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </TableCell>
        )}
      </TableRow>

      <StaffPasswordResetDialog
        staff={staff}
        open={isResetDialogOpen}
        onOpenChange={setIsResetDialogOpen}
      />

      <StaffDeleteDialog
        staff={staff}
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirmDelete={async () => {
          await onDelete(staff)
        }}
      />
    </>
  )
}
