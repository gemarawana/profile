'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

const FALLBACK_ORIGIN = 'https://gemarawana.or.id'

export function RequestedUrl({ fallbackPath }: { fallbackPath: string }) {
  const pathname = usePathname()
  const [displayUrl, setDisplayUrl] = useState(`${FALLBACK_ORIGIN}${fallbackPath}`)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const locationParam = params.get('location')
    setDisplayUrl(locationParam?.trim() || window.location.href)
  }, [pathname])

  return (
    <p className="mb-4 min-h-[1.5rem] break-all text-sm font-semibold text-[#1A0A0A] sm:text-base">
      {displayUrl}
    </p>
  )
}
