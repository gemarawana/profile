import { cookies } from 'next/headers'
import { requireAdmin } from '@/lib/auth/require-admin'
import {
  ADMIN_SESSION_COOKIE_NAME,
  parseAdminSessionExpiresAt,
} from '@/lib/auth/session'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { AdminSessionWatcher } from '@/components/admin/AdminSessionWatcher'
import { ToastViewport } from '@/components/ui/toast'

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user } = await requireAdmin()
  const cookieStore = await cookies()
  const expiresAt = parseAdminSessionExpiresAt(
    cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value
  )

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] lg:flex-row">
      <AdminSessionWatcher expiresAt={expiresAt} />
      <AdminSidebar email={user.email ?? 'Admin'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
      <ToastViewport />
    </div>
  )
}
