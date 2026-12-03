import type { ReactNode } from 'react'
import { PageTitle } from './page-title'

interface ErrorScreenProps {
  title: string
  description: string
  /** Botón o enlace para salir del error, por ejemplo "Volver a los tickets". */
  action?: ReactNode
}

/** Pantalla de error reutilizable: 403, 404 o error inesperado. Sin detalles técnicos (RF-12). */
export function ErrorScreen({ title, description, action }: ErrorScreenProps) {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
      <PageTitle title={title} />
      <h1 className="font-heading text-2xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      {action !== undefined && <div className="mt-2">{action}</div>}
    </section>
  )
}

/** Estilo compartido de las acciones de las pantallas de error. */
export const errorActionClassName =
  'inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
