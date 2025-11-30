// Staff role configuration
export const STAFF_ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'staff', label: 'Staff' },
] as const

export type StaffRole = 'admin' | 'staff'

/**
 * Get the display name for a role (UI only)
 * - owner -> General Manager
 * - admin -> Head of Department
 * - staff -> Staff Member
 */
export function getRoleDisplayName(role: string): string {
  switch (role) {
    case 'owner':
      return 'General Manager'
    case 'admin':
      return 'Head of Department'
    case 'staff':
      return 'Staff Member'
    default:
      return role.charAt(0).toUpperCase() + role.slice(1)
  }
}

