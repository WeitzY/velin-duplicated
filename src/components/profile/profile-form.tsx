'use client'

import { Loader2, User, Mail, Building2, Briefcase, KeyRound } from 'lucide-react'
import { useProfile } from '@/hooks/useProfile'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { PasswordChangeForm } from './password-change-form'
import { formatDepartmentName } from '@/lib/constants/departments'
import { getRoleDisplayName } from '@/lib/constants/roles'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function ProfileForm() {
  const { profile, isLoading } = useProfile()
  const { hotel, isLoading: hotelLoading } = useHotelManagement()

  if (isLoading || hotelLoading) {
    return (
      <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-muted-foreground animate-pulse">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="text-center py-12 bg-muted/10 rounded-2xl border border-dashed">
        <p className="text-muted-foreground">Unable to load profile data</p>
      </div>
    )
  }

  const departments = profile.department.map((dept) => formatDepartmentName(dept))
  const hasMultipleDepartments = departments.length > 1

  const detailItems = [
    {
      label: 'Name',
      icon: User,
      value: profile.name
    },
    {
      label: 'Email',
      icon: Mail,
      value: profile.email || 'No email linked'
    },
    {
      label: hasMultipleDepartments ? 'Departments' : 'Department',
      icon: Briefcase,
      value: departments.join(', '),
      isDepartment: true
    },
    {
      label: 'Role',
      icon: KeyRound,
      value: getRoleDisplayName(profile.role)
    },
    {
      label: 'Hotel',
      icon: Building2,
      value: hotel?.name || 'Unknown'
    }
  ]

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 pb-12">
      <div className="grid gap-6 md:grid-cols-2 items-stretch">
        {/* Personal Details */}
        <Card className="border border-border/50 bg-card/80 backdrop-blur-xl shadow-sm h-full flex flex-col">
          <CardHeader className="pb-6">
            <CardTitle className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20">
                <User className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              </div>
              Personal Details
            </CardTitle>
            <CardDescription className="text-sm sm:text-base text-muted-foreground mt-2">
              Your account and hotel details
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 px-4 sm:px-6">
            <div className="flex-1 flex flex-col gap-1">
              {detailItems.map(({ label, icon: Icon, value, isDepartment }, index) => (
                <div
                  key={label}
                  className="group relative"
                >
                  {index < detailItems.length - 1 && (
                    <div className="absolute bottom-0 left-0 right-0 h-px bg-border/50" />
                  )}
                  <div className="flex items-start sm:items-center gap-4 py-4 sm:py-5 px-2 rounded-lg hover:bg-muted/30 transition-all duration-200 group-hover:px-3">
                    <div className="flex-shrink-0 mt-0.5 sm:mt-0">
                      <div className="p-2.5 rounded-lg bg-muted/60 group-hover:bg-primary/10 border border-transparent group-hover:border-primary/20 transition-all duration-200">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-4">
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-sm sm:text-base font-medium text-muted-foreground group-hover:text-foreground transition-colors whitespace-nowrap">
                          {label}
                        </span>
                      </div>
                      <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1 sm:flex-initial sm:max-w-[65%] lg:max-w-[70%]">
                        <span className={`text-sm sm:text-base font-semibold text-foreground text-right break-words ${isDepartment ? 'break-all' : ''} overflow-wrap-anywhere`}>
                          {value}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Security */}
        <Card className="border border-border/50 bg-card/80 backdrop-blur-xl shadow-sm h-full flex flex-col">
          <CardHeader className="pb-6">
            <CardTitle className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20">
                <KeyRound className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              </div>
              Security
            </CardTitle>
            <CardDescription className="text-sm sm:text-base text-muted-foreground mt-2">
              Update your password and keep your account secure.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 px-4 sm:px-6">
            <PasswordChangeForm />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
