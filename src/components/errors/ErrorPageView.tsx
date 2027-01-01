import Image from 'next/image'
import Link from 'next/link'
import { RequestedUrl } from './RequestedUrl'

interface ErrorPageViewProps {
  code: '403' | '404'
  statusLabel: string
  heading: string
  description: string
  fallbackPath: string
  accentHex: string
  illustrationAlt: string
  illustrationWidth: number
  illustrationHeight: number
}

export function ErrorPageView({
  code,
  statusLabel,
  heading,
  description,
  fallbackPath,
  accentHex,
  illustrationAlt,
  illustrationWidth,
  illustrationHeight,
}: ErrorPageViewProps) {
  const cleanHex = accentHex.replace(/^#/, '')
  const illustrationSrc = `/api/error-illustration/${code}?color=${encodeURIComponent(cleanHex)}`

  return (
    <main
      lang="en"
      className="flex min-h-screen w-full items-center bg-white text-[#1A0A0A]"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-16 sm:px-10 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <p className="mb-3 text-base font-medium text-[#6B5A5A]">
              {statusLabel}
            </p>
            <h1 className="font-display mb-5 text-3xl font-bold leading-tight tracking-tight text-[#1A0A0A] sm:text-4xl">
              {heading}
            </h1>
            <RequestedUrl fallbackPath={fallbackPath} />
            <p className="mb-8 max-w-xl text-base leading-relaxed text-[#6B5A5A]">
              {description}
            </p>
            <Link
              href="/"
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-crimson px-6 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-crimson-dark active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              Go to Homepage
            </Link>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <Image
              src={illustrationSrc}
              alt={illustrationAlt}
              width={illustrationWidth}
              height={illustrationHeight}
              priority
              fetchPriority="high"
              unoptimized
              className="h-auto w-full max-w-[440px] select-none"
            />
          </div>
        </div>
      </div>
    </main>
  )
}
