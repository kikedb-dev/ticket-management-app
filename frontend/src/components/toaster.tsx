import { Toaster as Sonner } from 'sonner'

/**
 * Avisos flotantes de confirmación (lienzo, tablero Confirmaciones): fondo oscuro y texto
 * blanco. sonner los anuncia a los lectores de pantalla y los cierra solos.
 *
 * Se usa sonner directamente y no el componente de shadcn/ui, porque ese depende de
 * next-themes (modo oscuro), que esta aplicación no usa.
 */
export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      toastOptions={{
        style: {
          background: 'var(--brand)',
          color: '#ffffff',
          border: 'none',
          fontSize: '13px',
        },
      }}
    />
  )
}
