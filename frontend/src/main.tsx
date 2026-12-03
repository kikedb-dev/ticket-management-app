import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Los textos deben estar listos antes de dibujar la primera pantalla.
import './i18n'
import './index.css'
import { createApp } from './app/create-app'
import { AppProviders } from './app/providers'

// Una sola caché y un solo router para toda la vida de la página. Se crean aquí, en el punto
// de entrada, y no al importar un módulo: así las pruebas pueden crear los suyos sin efectos ocultos.
const { queryClient, router } = createApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders queryClient={queryClient} router={router} />
  </StrictMode>,
)
