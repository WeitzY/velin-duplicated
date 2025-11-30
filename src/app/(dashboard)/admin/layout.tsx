import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // Verify authentication
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  // Note: We no longer block non-admin users here.
  // Instead, the individual pages render in read-only mode for non-admins.
  // This allows staff to view settings/team info without making changes.

  return <>{children}</>
}

