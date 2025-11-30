'use client'

import { Loader2 } from 'lucide-react'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { useHealthMonitor } from '@/hooks/useHealthMonitor'
import { HotelStatusSection } from './system-health-section'
import { DepartmentsSection } from './departments-section'
import { LanguagesSection } from './languages-section'

interface HotelManagementSectionProps {
  canManage?: boolean
}

export function HotelManagementSection({ canManage = true }: HotelManagementSectionProps) {
  const { hotel, isLoading: isLoadingHotel, isUpdating, updateHotel } = useHotelManagement()
  const { isLoading: isLoadingHealth } = useHealthMonitor()

  // Wait for both hotel and health data to load
  if (isLoadingHotel || isLoadingHealth || !hotel) {
    return (
      <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading system settings…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <HotelStatusSection hotelTimezone={hotel.timezone || 'UTC'} />
      <DepartmentsSection
        hotel={hotel}
        isUpdating={isUpdating}
        onUpdate={updateHotel}
        canManage={canManage}
      />
      <LanguagesSection
        hotel={hotel}
        isUpdating={isUpdating}
        onUpdate={updateHotel}
        canManage={canManage}
      />
    </div>
  )
}
