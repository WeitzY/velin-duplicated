import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/layout/sidebar'
import { ThemeProvider } from '@/components/ui/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { MotionWrapper } from '@/components/ui/motion-wrapper'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // Verify authentication
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  // Invited users must complete password setup before seeing the dashboard
  if (user.user_metadata?.invited_by) {
    redirect('/reset/verify')
  }

  // Get hotel staff profile for role-based access
  const { data: staffProfile, error: staffError } = await supabase
    .from('hotel_staff')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (staffError) {
    // Intentionally not exposing server errors to client logs
  }

  if (!staffProfile) {
    // If no profile is found, it's a genuine error or the user isn't in the staff table.
    // The RLS policy should prevent this for valid users.
    redirect('/login')
  }

  return (
    <ThemeProvider defaultTheme="dark" storageKey="velin-dashboard-theme">
      <div className="flex min-h-screen bg-background overflow-x-hidden">
        {/* Sidebar */}
        <Sidebar />

        {/* Main content */}
        <main className="flex-1 lg:pl-[220px] pt-16 lg:pt-0">
          <div className="px-3 sm:px-4 md:px-6 py-4 sm:py-6 lg:px-8 lg:py-10">
            <div className="mx-auto max-w-7xl">
              <MotionWrapper>
                {children}
              </MotionWrapper>
            </div>
          </div>
        </main>

        {/* Toast notifications */}
        <Toaster />
      </div>
    </ThemeProvider>
  )
}