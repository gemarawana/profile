export const ADMIN_SESSION_COOKIE_NAME = 'gw_admin_session_exp'
export const DEFAULT_ADMIN_SESSION_MAX_AGE_SECONDS = 3600

/**
 * Returns the admin session lifetime in seconds (defaults to 3600s / 1 hour,
 * matching Supabase's default access token expiry).
 */
export function getAdminSessionMaxAgeSeconds(
  envValue: string | undefined = process.env.ADMIN_SESSION_MAX_AGE_SECONDS
): number {
  if (!envValue) return DEFAULT_ADMIN_SESSION_MAX_AGE_SECONDS
  const parsed = Number(envValue)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_ADMIN_SESSION_MAX_AGE_SECONDS
  }
  return Math.floor(parsed)
}

/**
 * Computes the absolute expiration timestamp (in ms) for a new admin session.
 */
export function createAdminSessionExpiresAt(
  nowMs = Date.now(),
  maxAgeSeconds = getAdminSessionMaxAgeSeconds()
): number {
  return nowMs + maxAgeSeconds * 1000
}

/**
 * Parses the stored expiration timestamp cookie value, returning null if invalid.
 */
export function parseAdminSessionExpiresAt(raw: string | undefined | null): number | null {
  if (!raw) return null
  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed <= 0) return null
  return parsed
}

/**
 * Checks whether an admin session cookie is missing, malformed, or expired.
 */
export function isAdminSessionExpired(
  raw: string | undefined | null,
  nowMs = Date.now()
): boolean {
  const expiresAt = parseAdminSessionExpiresAt(raw)
  if (expiresAt === null) return true
  return nowMs >= expiresAt
}
