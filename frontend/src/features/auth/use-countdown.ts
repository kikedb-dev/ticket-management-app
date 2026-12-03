import { useEffect, useState } from 'react'

/**
 * Cuenta regresiva en segundos, para el bloqueo por demasiados intentos (429).
 * Se calcula contra la hora real, así no se atrasa si el navegador pausa la pestaña.
 */
export function useCountdown(): { remaining: number; start: (seconds: number) => void } {
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (endsAt === null) {
      return
    }

    const timer = setInterval(() => {
      const current = Date.now()
      setNow(current)

      if (current >= endsAt) {
        setEndsAt(null)
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [endsAt])

  const remaining = endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000))

  return {
    remaining,
    start: (seconds: number) => {
      const current = Date.now()
      setNow(current)
      setEndsAt(current + seconds * 1000)
    },
  }
}

/** 58 → "0:58"; 125 → "2:05". */
export function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
