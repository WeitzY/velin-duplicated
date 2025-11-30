'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { MoreHorizontal, Shield, Building, Mail, Loader2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatDepartmentName } from '@/lib/constants/departments'
import { getRoleDisplayName } from '@/lib/constants/roles'
import { StaffPasswordResetDialog } from './staff-password-reset-dialog'
import { StaffDeleteDialog } from './staff-delete-dialog'
import type { Database } from '@/lib/supabase/types'
import { formatDateInHotelTimezone } from '@/lib/utils/timezone'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

interface StaffMobileCardProps {
  staff: HotelStaff & { email?: string }
  onEdit: (staff: HotelStaff) => void
  onDelete: (staff: HotelStaff) => void
  isDemoUser: boolean
  isActivated: boolean
  onRevokeInvite: (staff: HotelStaff) => Promise<void>
  hotelTimezone: string
  canManage?: boolean
}

export function StaffMobileCard({
  staff,
  onEdit,
  onDelete,
  isDemoUser,
  isActivated,
  onRevokeInvite,
  hotelTimezone,
  canManage = true
}: StaffMobileCardProps) {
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
      <div className={`rounded-xl border border-border/50 p-4 backdrop-blur-sm shadow-sm ${!isActivated ? "bg-muted/30" : "bg-card/40"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <p className="text-base font-semibold text-foreground">
            {staff.name || 'Unknown'}
          </p>
          <p className="text-xs text-muted-foreground">
            Member since {formatDateInHotelTimezone(staff.created_at, hotelTimezone)}
          </p>
          {!isActivated && canManage && (
            <div className="mt-1 space-y-2">
              <p className="text-xs font-medium text-amber-600">
                Account not activated
              </p>
              <Button
                size="sm"
                variant="outline"
                className="w-full border-destructive/40 text-destructive hover:bg-destructive/10"
                onClick={handleRevokeInvite}
                disabled={isRevoking || isDemoUser || staff.role === 'owner'}
              >
                {isRevoking ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Revoking…
                  </>
                ) : (
                  'Revoke invitation'
                )}
              </Button>
            </div>
          )}
          {!isActivated && !canManage && (
            <p className="text-xs font-medium text-amber-600 mt-1">
              Account not activated
            </p>
          )}
        </div>
        {canManage && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                aria-label="Staff actions"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-lg">
              <DropdownMenuItem
                onClick={() => onEdit(staff)}
                disabled={isDemoUser || staff.role === 'owner'}
              >
                Edit Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setIsResetDialogOpen(true)}
                disabled={isDemoUser || staff.role === 'owner' || !staff.email}
              >
                Reset Password
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setIsDeleteDialogOpen(true)}
                className="text-destructive"
                disabled={isDemoUser || staff.role === 'owner'}
              >
                Remove Staff
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="mt-3 grid gap-2 text-sm text-foreground/90">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">
            {getRoleDisplayName(staff.role || 'staff')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Building className="h-4 w-4 text-muted-foreground" />
          <span>
            {Array.isArray(staff.department) 
              ? staff.department.map(dept => formatDepartmentName(dept)).join(' • ')
              : formatDepartmentName(staff.department || 'Unknown')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-muted-foreground" />
          <span className="break-words">{staff.email || 'Not available'}</span>
        </div>
      </div>
    </div>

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

