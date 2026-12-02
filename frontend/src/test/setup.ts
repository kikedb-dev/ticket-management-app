// Agrega comparadores como toBeInTheDocument() a expect() de Vitest.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
// Los componentes usan textos traducidos, igual que en la aplicación.
import '@/i18n'
import { server } from './server'

// Una solicitud sin respuesta definida en la prueba la hace fallar: así no pasa inadvertida.
// En MSW 3 la opción se llama onUnhandledFrame (cubre HTTP y WebSocket).
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  // Los borradores de comentarios viven en sessionStorage: cada prueba empieza sin ellos.
  sessionStorage.clear()
})

afterAll(() => server.close())
