'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

/**
 * Watches the admin session expiration and Supabase auth state on the client,
 * revoking the session and redirecting to /admin/login when the token expires.
 */
export function AdminSessionWatcher({ expiresAt }: { expiresAt: number | null }) {
  const router = useRouter()
  const revokingRef = useRef(false)

  const revokeAndRedirect = useCallback(async () => {
    if (revokingRef.current) return
    revokingRef.current = true

    try {
      const supabase = createClient()
      await supabase.auth.signOut({ scope: 'local' })
    } catch {
      // Proceed with cookie cleanup and redirect even if local signOut fails
    }

    try {
      await fetch('/api/admin/session', { method: 'DELETE' })
    } catch {
      // Ignore network errors during redirect
    }

    router.replace('/admin/login?reason=session_expired')
    router.refresh()
  }, [router])

  useEffect(() => {
    if (!expiresAt || Date.now() >= expiresAt) {
      void revokeAndRedirect()
      return
    }

    let timerId: ReturnType<typeof setTimeout> | undefined

    const scheduleCheck = () => {
      if (timerId) clearTimeout(timerId)
      const remaining = expiresAt - Date.now()
      if (remaining <= 0) {
        void revokeAndRedirect()
        return
      }
      // Clamp to 32-bit signed max timeout; re-checks on wake if longer
      const delay = Math.min(remaining, 2_147_483_647)
      timerId = setTimeout(scheduleCheck, delay)
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return
      if (Date.now() >= expiresAt) {
        void revokeAndRedirect()
      }
    }

    scheduleCheck()
    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)

    return () => {
      if (timerId) clearTimeout(timerId)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
    }
  }, [expiresAt, revokeAndRedirect])

  useEffect(() => {
    const supabase = createClient()
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && !revokingRef.current) {
        revokingRef.current = true
        void fetch('/api/admin/session', { method: 'DELETE' }).finally(() => {
          router.replace('/admin/login?reason=session_expired')
          router.refresh()
        })
      }
    })

    return () => {
      data.subscription.unsubscribe()
    }
  }, [router])

  return null
}
