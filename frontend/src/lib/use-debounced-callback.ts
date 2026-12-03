import { useEffect, useRef } from 'react'

/**
 * Retrasa una acción hasta que pasen `delay` ms sin volver a pedirla (debounce).
 *
 * Uso típico: buscar mientras se escribe. Con "impresora" no se hacen nueve búsquedas, una por
 * letra, sino una cuando la persona deja de escribir.
 *
 * - run: programa la acción y reinicia la espera si ya había una pendiente.
 * - cancel: descarta la acción pendiente (por ejemplo, al limpiar los filtros).
 */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay: number,
): { run: (...args: Args) => void; cancel: () => void } {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Siempre se ejecuta la versión más reciente de la acción, aunque cambie entre teclas.
  const latest = useRef(callback)

  useEffect(() => {
    latest.current = callback
  })

  // Si el componente desaparece, no queda una acción pendiente.
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current)
    },
    [],
  )

  const cancel = () => {
    if (timer.current !== null) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }

  const run = (...args: Args) => {
    cancel()
    timer.current = setTimeout(() => {
      timer.current = null
      latest.current(...args)
    }, delay)
  }

  return { run, cancel }
}
