import type { Metadata } from 'next'
import { ErrorPageView } from '@/components/errors/ErrorPageView'
import { getThemeColor } from '@/lib/dal'

export const metadata: Metadata = {
  title: '404 Not Found - Gemarawana',
  description: 'The requested page could not be found.',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function NotFound() {
  const themeColor = await getThemeColor()

  return (
    <ErrorPageView
      code="404"
      statusLabel="404 Not Found"
      heading="Page Not Found: This Route Does Not Exist"
      description="The page you are looking for may have been moved, removed, or the address might be mistyped."
      fallbackPath="/404"
      accentHex={themeColor.primary}
      illustrationAlt="Hiker checking an outdoor trail map for a missing route"
      illustrationWidth={832}
      illustrationHeight={646}
    />
  )
}
