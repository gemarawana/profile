import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ADMIN_SESSION_COOKIE_NAME,
  DEFAULT_ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSessionExpiresAt,
  getAdminSessionMaxAgeSeconds,
  isAdminSessionExpired,
  parseAdminSessionExpiresAt,
} from '../auth/session.ts'

test('admin session utilities', async (t) => {
  await t.test('uses 3600 seconds as the default admin session max age', () => {
    assert.equal(ADMIN_SESSION_COOKIE_NAME, 'gw_admin_session_exp')
    assert.equal(DEFAULT_ADMIN_SESSION_MAX_AGE_SECONDS, 3600)
    assert.equal(getAdminSessionMaxAgeSeconds(undefined), 3600)
    assert.equal(getAdminSessionMaxAgeSeconds('invalid'), 3600)
    assert.equal(getAdminSessionMaxAgeSeconds('-10'), 3600)
    assert.equal(getAdminSessionMaxAgeSeconds('7200'), 7200)
  })

  await t.test('computes expiration timestamp from current time and max age', () => {
    const now = 1_700_000_000_000
    assert.equal(createAdminSessionExpiresAt(now, 3600), now + 3_600_000)
  })

  await t.test('treats missing, malformed, or past timestamps as expired', () => {
    const now = 1_700_000_000_000
    assert.equal(parseAdminSessionExpiresAt(undefined), null)
    assert.equal(parseAdminSessionExpiresAt('abc'), null)
    assert.equal(isAdminSessionExpired(undefined, now), true)
    assert.equal(isAdminSessionExpired('abc', now), true)
    assert.equal(isAdminSessionExpired(String(now), now), true)
    assert.equal(isAdminSessionExpired(String(now - 1000), now), true)
    assert.equal(isAdminSessionExpired(String(now + 1000), now), false)
  })
})
