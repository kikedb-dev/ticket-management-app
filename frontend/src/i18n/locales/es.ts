// Textos de la interfaz en español, el idioma predeterminado (DEC-010).
// Este objeto define la forma de todos los idiomas: en.ts debe tener exactamente las mismas claves.
export const es = {
  app: {
    name: 'Gestión de Tickets',
    mainNavigation: 'Navegación principal',
    loading: 'Cargando…',
  },
  roles: {
    user: 'Usuario',
    agent: 'Agente',
    admin: 'Administrador',
  },
  session: {
    expired: 'Tu sesión expiró. Vuelve a iniciar sesión para continuar.',
  },
  signIn: {
    title: 'Iniciar sesión',
    pending: 'El formulario de acceso está en preparación.',
  },
  tickets: {
    title: 'Tickets',
    pending: 'El listado de tickets está en preparación.',
    detailTitle: 'Ticket #{{id}}',
    detailPending: 'El detalle del ticket está en preparación.',
  },
  errors: {
    notFound: {
      title: 'No encontramos lo que buscas',
      description: 'Puede que no exista o que no tengas acceso.',
    },
    forbidden: {
      title: 'No tienes permiso',
      description: 'Tu cuenta no puede realizar esta acción.',
    },
    unexpected: {
      title: 'Algo salió mal',
      description: 'Ocurrió un error inesperado. Vuelve a intentarlo en unos momentos.',
    },
  },
  actions: {
    backToTickets: 'Volver a los tickets',
    retry: 'Reintentar',
  },
}

export type Messages = typeof es
