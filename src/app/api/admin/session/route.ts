import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  ADMIN_SESSION_COOKIE_NAME,
  createAdminSessionExpiresAt,
  getAdminSessionMaxAgeSeconds,
} from '@/lib/auth/session'

/**
 * Issues the admin session expiration cookie after a verified Supabase login.
 */
export async function POST() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()

  if (error || !data?.claims) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const maxAge = getAdminSessionMaxAgeSeconds()
  const expiresAt = createAdminSessionExpiresAt(Date.now(), maxAge)

  const response = NextResponse.json({ expiresAt })
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, String(expiresAt), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  })

  return response
}

/**
 * Clears the admin session expiration cookie on logout or expiry.
 */
export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
  return response
}
