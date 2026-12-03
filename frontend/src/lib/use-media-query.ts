import { useSyncExternalStore } from 'react'

/** Desde este ancho se usa la versión de escritorio (el "md" de Tailwind). */
export const DESKTOP_QUERY = '(min-width: 768px)'

/**
 * ¿Cumple la pantalla la media query? Se actualiza al girar el teléfono o cambiar el tamaño de
 * la ventana. useSyncExternalStore es la forma que ofrece React para leer un valor externo
 * (aquí, el navegador) sin desfases entre lo que se dibuja y el valor real.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}

/** Atajo: true en escritorio y tabletas anchas, false en el celular. */
export function useIsDesktop(): boolean {
  return useMediaQuery(DESKTOP_QUERY)
}
