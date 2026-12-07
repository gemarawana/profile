import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import {
  ADMIN_SESSION_COOKIE_NAME,
  isAdminSessionExpired,
} from '@/lib/auth/session'

export async function getSessionUser() {
  const cookieStore = await cookies()
  const rawSessionExp = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value
  if (isAdminSessionExpired(rawSessionExp)) {
    return null
  }

  const supabase = await createClient()
  const { data: claimsData, error } = await supabase.auth.getClaims()
  if (error || !claimsData?.claims) return null

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return null
  return user
}

export async function requireAdmin() {
  const user = await getSessionUser()
  if (!user) {
    redirect('/admin/login?reason=session_expired')
  }
  return { user }
}
