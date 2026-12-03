/**
 * Ancho de pantalla simulado para las pruebas. jsdom no tiene matchMedia, así que se reemplaza
 * por uno que responde las media queries "(min-width: Npx)" según este ancho.
 * Por defecto las pruebas corren como escritorio; setMobileViewport() las pasa a celular.
 */
let width = 1280
const listeners = new Set<() => void>()

function matches(query: string): boolean {
  const minWidth = /\(min-width:\s*(\d+)px\)/.exec(query)
  return minWidth === null ? false : width >= Number(minWidth[1])
}

export function installMatchMedia(): void {
  window.matchMedia = (query: string) =>
    ({
      get matches() {
        return matches(query)
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      addListener: (listener: () => void) => listeners.add(listener),
      removeListener: (listener: () => void) => listeners.delete(listener),
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList
}

/** Cambia el ancho y avisa a quien esté escuchando, como al girar el teléfono. */
export function setViewportWidth(next: number): void {
  width = next
  listeners.forEach((listener) => listener())
}

/** Ancho de un teléfono común (390 px), como los tableros móviles del lienzo. */
export function setMobileViewport(): void {
  setViewportWidth(390)
}

export function resetViewport(): void {
  setViewportWidth(1280)
}
