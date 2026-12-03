// Agrega comparadores como toBeInTheDocument() a expect() de Vitest.
import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
// Los componentes usan textos traducidos, igual que en la aplicación.
import i18n from '@/i18n'
import { server } from './server'
import { installMatchMedia, resetViewport } from './viewport'

// findBy… y waitFor esperan hasta 3 s (por defecto, 1 s). Con la suite completa los archivos
// corren en paralelo y la primera prueba de cada uno puede tardar más en cargar; solo se espera
// más cuando hace falta, así que ninguna prueba se vuelve más lenta.
configure({ asyncUtilTimeout: 3000 })

// jsdom no tiene matchMedia: se simula un ancho de pantalla (escritorio por defecto).
installMatchMedia()

// Una solicitud sin respuesta definida en la prueba la hace fallar: así no pasa inadvertida.
// En MSW 3 la opción se llama onUnhandledFrame (cubre HTTP y WebSocket).
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

// Las pantallas se descargan al visitarlas (import() en app/routes.tsx). En el navegador eso
// tarda milisegundos; en las pruebas, la primera vez Vitest debe transformar cada archivo y sus
// dependencias, y con la suite en paralelo la primera prueba de cada archivo superaría la espera
// de findBy…. Se cargan antes de las pruebas: luego import() las encuentra listas, como en
// producción cuando el archivo ya está en la caché del navegador.
beforeAll(async () => {
  await Promise.all([
    import('@/features/auth/sign-in-page'),
    import('@/features/auth/signed-out-page'),
    import('@/features/tickets/tickets-page'),
    import('@/features/tickets/new-ticket-page'),
    import('@/features/tickets/ticket-detail-page'),
  ])
}, 30_000)

afterEach(() => {
  cleanup()
  server.resetHandlers()
  // Los borradores de comentarios viven en sessionStorage: cada prueba empieza sin ellos.
  sessionStorage.clear()
  // El idioma es global: cada prueba empieza en español, como la aplicación.
  void i18n.changeLanguage('es')
  resetViewport()
})

afterAll(() => server.close())
