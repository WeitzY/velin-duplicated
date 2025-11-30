'use client'

import { useState } from 'react'
import { useStaffManagement } from '@/hooks/useStaffManagement'
import { useAuth } from '@/hooks/useAuth'
import { StaffManagementModal } from '@/components/staff-management/staff-modal-edit'
import { StaffManagementSection } from '@/components/staff-management/staff-management-section'
import type { Database } from '@/lib/supabase/types'

type HotelStaff = Database['public']['Tables']['hotel_staff']['Row']

export default function StaffPage() {
    const [editingStaff, setEditingStaff] = useState<HotelStaff | null>(null)
    const [isCreatingStaff, setIsCreatingStaff] = useState(false)
    const { isAdminOrOwner } = useAuth()

    const {
        staffMembers,
        isLoading,
        isCreating,
        isUpdating,
        createStaffMember,
        updateStaffMember,
        deleteStaffMember,
        revokeStaffInvitation
    } = useStaffManagement()

    const startCreatingStaff = () => {
        setIsCreatingStaff(true)
        setEditingStaff(null)
    }

    const startEditingStaff = (staff: HotelStaff) => {
        setEditingStaff(staff)
        setIsCreatingStaff(false)
    }

    const handleSaveStaff = async (formData: {
        name: string
        email: string
        role: string
        department: string[]
    }) => {
        try {
            if (isCreatingStaff) {
                await createStaffMember(formData)
            } else if (editingStaff) {
                await updateStaffMember(editingStaff.id || '', {
                    name: formData.name,
                    role: formData.role,
                    department: Array.isArray(formData.department) ? formData.department : [formData.department]
                })
            }
            setEditingStaff(null)
            setIsCreatingStaff(false)
        } catch {
            // Error is handled in the hook
        }
    }

    const handleDeleteStaff = async (staff: HotelStaff) => {
        await deleteStaffMember(staff.id || '')
    }

    const handleRevokeInvite = async (staff: HotelStaff) => {
        await revokeStaffInvitation(staff.id || '')
    }

    const handleCloseModal = () => {
        setEditingStaff(null)
        setIsCreatingStaff(false)
    }

    const isModalOpen = editingStaff !== null || isCreatingStaff

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Staff Management</h1>
                <p className="text-muted-foreground mt-1 text-sm sm:text-base">
                    Manage team members, roles, and permissions
                </p>
            </div>

            <StaffManagementSection
                staffMembers={staffMembers}
                isLoading={isLoading}
                onCreateStaff={startCreatingStaff}
                onEditStaff={startEditingStaff}
                onDeleteStaff={handleDeleteStaff}
                onRevokeInvite={handleRevokeInvite}
                canManage={isAdminOrOwner}
            />

            <StaffManagementModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                editingStaff={editingStaff}
                isCreating={isCreating}
                isUpdating={isUpdating}
                onSave={handleSaveStaff}
            />
        </div>
    )
}
