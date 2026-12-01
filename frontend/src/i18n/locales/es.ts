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
    subtitle: 'Inicia sesión con tu cuenta de la organización.',
    email: 'Correo electrónico',
    password: 'Contraseña',
    submit: 'Iniciar sesión',
    submitting: 'Iniciando sesión…',
    retryIn: 'Reintentar en {{time}}',
    help: '¿No puedes ingresar? Pide ayuda al administrador del sistema.',
    invalidCredentials:
      'El correo o la contraseña no son correctos. Revisa los datos e inténtalo de nuevo.',
    tooManyAttempts: 'Demasiados intentos.',
    tooManyAttemptsDetail: 'Por seguridad, espera antes de volver a intentarlo.',
    unexpected: 'No pudimos iniciar sesión. Inténtalo de nuevo en unos momentos.',
    validation: {
      emailRequired: 'Ingresa tu correo electrónico.',
      emailInvalid: 'Ingresa un correo electrónico válido.',
      passwordRequired: 'Ingresa tu contraseña.',
    },
  },
  signOut: {
    action: 'Cerrar sesión',
    pending: 'Cerrando sesión…',
    failed: 'No pudimos cerrar la sesión. Inténtalo de nuevo.',
    doneTitle: 'Cerraste sesión',
    doneDescription:
      'Tu sesión terminó en este navegador. Si usas un equipo compartido, puedes cerrar esta ventana.',
    signInAgain: 'Volver a iniciar sesión',
  },
  tickets: {
    views: {
      all: 'Todos los tickets',
      assigned: 'Asignados a mí',
      mine: 'Mis solicitudes',
      mineRequester: 'Mis tickets',
    },
    subtitles: {
      all: 'Solicitudes de toda la organización, de la más reciente a la más antigua.',
      assigned: 'Tickets en los que eres responsable. Si te reasignan, dejan de aparecer aquí.',
      mine: 'Solicitudes que registraste y su avance.',
    },
    columns: {
      id: 'N.º',
      title: 'Título',
      status: 'Estado',
      priority: 'Prioridad',
      assignee: 'Responsable',
      requester: 'Solicitante',
      created: 'Creado',
    },
    status: { open: 'Abierto', in_progress: 'En progreso', resolved: 'Resuelto' },
    priority: { low: 'Baja', medium: 'Media', high: 'Alta' },
    unassigned: 'Sin asignar',
    loading: 'Cargando tickets…',
    range_one: '{{from}}–{{to}} de {{count}} ticket',
    range_other: '{{from}}–{{to}} de {{count}} tickets',
    page: 'Página {{page}} de {{pages}}',
    timeZone: 'Horas en {{zone}}',
    pagination: 'Paginación',
    previous: 'Anterior',
    next: 'Siguiente',
    empty: {
      all: {
        title: 'Todavía no hay tickets',
        description: 'Cuando alguien registre una solicitud, aparecerá aquí.',
      },
      assigned: {
        title: 'No tienes tickets asignados',
        description: 'Cuando te asignen un ticket, aparecerá aquí.',
      },
      mine: {
        title: 'Aún no tienes tickets',
        description: 'Cuando registres una solicitud, aparecerá aquí con su estado.',
      },
    },
    pageOutOfRange: 'Esta página no existe.',
    firstPage: 'Ir a la primera página',
    loadError: 'No pudimos cargar los tickets. Revisa tu conexión e inténtalo de nuevo.',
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
