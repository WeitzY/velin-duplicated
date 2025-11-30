'use client'

import { ProfileForm } from '@/components/profile/profile-form'

export default function ProfilePage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Profile Settings</h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Manage your personal information and security preferences
        </p>
      </div>

      <ProfileForm />
    </div>
  )
}

