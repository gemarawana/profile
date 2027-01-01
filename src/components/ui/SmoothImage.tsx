'use client'

import { useCallback, useState } from 'react'
import Image, { type ImageProps } from 'next/image'
import { cn } from '@/lib/utils'

export function SmoothImage({
  className,
  alt,
  onLoad,
  priority,
  fetchPriority,
  ...props
}: ImageProps) {
  const [isLoaded, setIsLoaded] = useState(Boolean(priority))

  const handleImgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (!priority && img?.complete && img.naturalWidth > 0) {
        setIsLoaded(true)
      }
    },
    [priority]
  )

  return (
    <Image
      ref={handleImgRef}
      alt={alt || ''}
      priority={priority}
      fetchPriority={priority ? (fetchPriority ?? 'high') : fetchPriority}
      className={cn(
        !priority && 'transition-opacity duration-500 ease-out',
        priority || isLoaded ? 'opacity-100' : 'opacity-0',
        className
      )}
      onLoad={(e) => {
        if (!priority) {
          setIsLoaded(true)
        }
        if (onLoad) {
          onLoad(e)
        }
      }}
      {...props}
    />
  )
}
