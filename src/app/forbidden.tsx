import type { Metadata } from 'next'
import { ErrorPageView } from '@/components/errors/ErrorPageView'
import { getThemeColor } from '@/lib/dal'

export const metadata: Metadata = {
  title: '403 Forbidden - Gemarawana',
  description: 'Restricted access. Permission is required to view this page.',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function Forbidden() {
  const themeColor = await getThemeColor()

  return (
    <ErrorPageView
      code="403"
      statusLabel="403 Forbidden"
      heading="Restricted Access: Permission Needed to Proceed"
      description="You don't have permission to access this content. Contact your administrator for assistance."
      fallbackPath="/403"
      accentHex={themeColor.primary}
      illustrationAlt="Person standing beside an access-denied security terminal"
      illustrationWidth={742}
      illustrationHeight={713}
    />
  )
}
