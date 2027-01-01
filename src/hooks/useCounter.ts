'use client'

import { useState, useEffect } from 'react'

export function useCounter(target: number, active: boolean, duration = 1800) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!active) return
    if (target <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(target)
      return
    }

    let rafId = 0
    let startTime: number | null = null
    let lastValue = -1

    const tick = (timestamp: number) => {
      if (startTime === null) startTime = timestamp
      const progress = Math.min(1, (timestamp - startTime) / duration)
      const nextValue = Math.round(progress * target)

      if (nextValue !== lastValue) {
        lastValue = nextValue
        setCount(nextValue)
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [active, target, duration])

  return count
}
