'use client'

import { HotelManagementSection } from '@/components/system-settings/hotel-management-section'
import { useAuth } from '@/hooks/useAuth'

export default function SettingsPage() {
    const { isAdminOrOwner } = useAuth()
    
    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Hotel Settings</h1>
                <p className="text-muted-foreground mt-1">
                    Configure departments, languages, and system preferences
                </p>
            </div>

            <HotelManagementSection canManage={isAdminOrOwner} />
        </div>
    )
}
