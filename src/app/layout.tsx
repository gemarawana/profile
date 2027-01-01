import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { Plus_Jakarta_Sans, Inter } from 'next/font/google'
import './globals.css'
import ModalProvider from '@/components/ui/ModalProvider'
import { getThemeColor } from '@/lib/dal'
import { getThemeCssVariables } from '@/lib/theme'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Gemarawana - Telkom University',
  description: 'Gemarawana adalah organisasi mahasiswa penggiat alam Telkom University yang menjadi ruang untuk menjelajah, belajar, berkembang, dan membangun pengalaman bersama.',
  icons: {
    icon: '/gemarawana_color.png',
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const themeColor = await getThemeColor()
  const themeStyle = getThemeCssVariables(themeColor) as CSSProperties

  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${inter.variable}`}
      style={themeStyle}
    >
      <body suppressHydrationWarning>
        <ModalProvider>
          {children}
        </ModalProvider>
      </body>
    </html>
  )
}
