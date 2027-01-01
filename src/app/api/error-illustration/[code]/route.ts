import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse, type NextRequest } from 'next/server'
import { DEFAULT_THEME_COLOR } from '@/lib/theme'

const SVG_FILES: Record<string, string> = {
  '403': '403-forbidden.svg',
  '404': '404-not-found.svg',
}

const HEX_PATTERN = /^[0-9a-fA-F]{6}$/

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params
  const filename = SVG_FILES[code]

  if (!filename) {
    return new NextResponse('Not Found', { status: 404 })
  }

  const rawColor = request.nextUrl.searchParams.get('color')?.replace(/^#/, '')
  const accentHex =
    rawColor && HEX_PATTERN.test(rawColor)
      ? `#${rawColor.toUpperCase()}`
      : DEFAULT_THEME_COLOR.primary

  const svgPath = path.join(process.cwd(), 'public', 'images', 'errors', filename)
  const rawSvg = await readFile(svgPath, 'utf8')
  const themedSvg = rawSvg.replaceAll('var(--primary-svg-color, #8B1D1D)', accentHex)

  return new NextResponse(themedSvg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  })
}
