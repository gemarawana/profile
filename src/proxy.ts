import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import {
  ADMIN_SESSION_COOKIE_NAME,
  isAdminSessionExpired,
} from '@/lib/auth/session'

function copyCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach(cookie => {
    to.cookies.set(cookie)
  })
}

function clearSessionCookie(res: NextResponse) {
  res.cookies.set(ADMIN_SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !publishableKey) {
    return response
  }

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  const { data: claimsData } = await supabase.auth.getClaims()
  const isAuthenticated = Boolean(claimsData?.claims)

  const pathname = request.nextUrl.pathname
  const isAdminRoute = pathname.startsWith('/admin')
  const isLoginRoute = pathname === '/admin/login'
  const rawSessionExp = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value
  const sessionExpired = isAdminSessionExpired(rawSessionExp)

  if (isAdminRoute && isAuthenticated && sessionExpired) {
    await supabase.auth.signOut({ scope: 'local' })

    if (!isLoginRoute) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/admin/login'
      redirectUrl.searchParams.set('reason', 'session_expired')
      redirectUrl.searchParams.set('next', pathname)
      const redirectResponse = NextResponse.redirect(redirectUrl)
      copyCookies(response, redirectResponse)
      clearSessionCookie(redirectResponse)
      return redirectResponse
    }

    clearSessionCookie(response)
    return response
  }

  if (isAdminRoute && !isLoginRoute && !isAuthenticated) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/admin/login'
    if (rawSessionExp !== undefined) {
      redirectUrl.searchParams.set('reason', 'session_expired')
    }
    redirectUrl.searchParams.set('next', pathname)
    const redirectResponse = NextResponse.redirect(redirectUrl)
    if (rawSessionExp !== undefined) {
      clearSessionCookie(redirectResponse)
    }
    return redirectResponse
  }

  if (isLoginRoute && isAuthenticated && !sessionExpired) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/admin'
    redirectUrl.search = ''
    return NextResponse.redirect(redirectUrl)
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api/error-illustration|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
