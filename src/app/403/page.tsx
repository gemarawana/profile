import type { Metadata } from 'next'
import Forbidden from '@/app/forbidden'

export const metadata: Metadata = {
  title: '403 Forbidden - Gemarawana',
  description: 'Restricted access. Permission is required to view this page.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function ForbiddenPage() {
  return <Forbidden />
}
