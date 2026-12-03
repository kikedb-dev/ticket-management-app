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
  language: {
    label: 'Idioma de la interfaz',
    failed: 'No pudimos guardar el idioma. Inténtalo de nuevo en unos momentos.',
  },
  session: {
    expired: 'Tu sesión expiró. Vuelve a iniciar sesión para continuar.',
  },
  signIn: {
    subtitle: 'Inicia sesión con tu cuenta de la organización.',
    email: 'Correo electrónico',
    emailPlaceholder: 'nombre@empresa.cl',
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
    filters: {
      label: 'Filtrar tickets',
      search: 'Buscar',
      searchPlaceholder: 'N.º de ticket, título o descripción',
      status: 'Estado',
      priority: 'Prioridad',
      assignee: 'Responsable',
      allStatuses: 'Todos',
      allPriorities: 'Todas',
      anyAssignee: 'Cualquiera',
      clear: 'Limpiar filtros',
      applied: '{{name}}: {{value}}',
    },
    noMatches: {
      title: 'No hay tickets que coincidan',
      queryAndFilters: 'Ningún ticket coincide con «{{q}}» y los filtros {{filters}}.',
      query: 'Ningún ticket coincide con «{{q}}».',
      filters: 'Ningún ticket coincide con los filtros {{filters}}.',
    },
    pageOutOfRange: 'Esta página no existe.',
    firstPage: 'Ir a la primera página',
    loadError: 'No pudimos cargar los tickets. Revisa tu conexión e inténtalo de nuevo.',
    newTicket: 'Nuevo ticket',
  },
  newTicket: {
    title: 'Nuevo ticket',
    subtitle: 'Describe el problema o la solicitud con el detalle necesario para atenderla.',
    breadcrumb: 'Ruta',
    titleLabel: 'Título',
    titleHint: 'Entre 5 y 150 caracteres. Resume el problema en una frase.',
    descriptionLabel: 'Descripción',
    descriptionHint: 'Entre 10 y 10.000 caracteres. Incluye qué intentaste y desde cuándo ocurre.',
    counter: '{{current}} / {{max}}',
    defaults:
      'El ticket se registrará como <strong>Abierto</strong> y con prioridad <strong>Media</strong>. Un administrador revisará la prioridad y asignará a la persona responsable.',
    cancel: 'Cancelar',
    submit: 'Crear ticket',
    submitting: 'Creando ticket…',
    created: 'Ticket #{{id}} creado. Lo verás en {{view}}.',
    unexpected:
      'No pudimos crear el ticket. Lo que escribiste sigue aquí: inténtalo de nuevo en unos momentos.',
    validation: {
      titleLength: 'El título debe tener entre 5 y 150 caracteres.',
      titleBlank: 'El título no puede contener solo espacios.',
      descriptionLength: 'La descripción debe tener entre 10 y 10.000 caracteres.',
      descriptionBlank: 'La descripción no puede contener solo espacios.',
    },
  },
  ticketDetail: {
    title: 'Ticket #{{id}}',
    priorityChip: { low: 'Prioridad baja', medium: 'Prioridad media', high: 'Prioridad alta' },
    description: 'Descripción',
    details: 'Detalles',
    updated: 'Actualizado',
    resolved: 'Resuelto',
    notResolved: '—',
    requesterNote:
      'El equipo de soporte actualiza el estado de tu ticket. Mientras no esté resuelto, puedes sumar información en los comentarios.',
    loading: 'Cargando ticket…',
    loadError: 'No pudimos cargar el ticket. Revisa tu conexión e inténtalo de nuevo.',
    notFound: {
      title: 'No encontramos este ticket',
      description: 'Puede que el número no exista o que no tengas acceso a él.',
      back: 'Volver al listado',
    },
  },
  comments: {
    title: 'Comentarios',
    count_one: '{{count}} comentario',
    count_other: '{{count}} comentarios',
    empty: 'Aún no hay comentarios en este ticket.',
    loading: 'Cargando comentarios…',
    loadError: 'No pudimos cargar los comentarios.',
    showMore: 'Mostrar más comentarios',
    loadingMore: 'Cargando más comentarios…',
    roles: { user: 'Solicitante', agent: 'Agente', admin: 'Administrador' },
    label: 'Agregar comentario',
    placeholder: 'Escribe información útil para la atención del ticket',
    note: 'Texto sin formato. Los comentarios no se pueden editar ni eliminar.',
    submit: 'Comentar',
    submitting: 'Publicando…',
    published: 'Comentario publicado.',
    draftRestored: 'Recuperamos el comentario que no alcanzaste a enviar.',
    locked: 'Ticket resuelto: no admite nuevos comentarios.',
    resolvedWhileWriting:
      'Este ticket se resolvió mientras escribías y ya no admite comentarios. Tu texto, por si quieres guardarlo:',
    unexpected: 'No pudimos publicar el comentario. Tu texto sigue aquí: inténtalo de nuevo.',
    validation: {
      required: 'Escribe un comentario antes de publicarlo.',
      blank: 'El comentario no puede contener solo espacios.',
      tooLong: 'El comentario puede tener hasta 5.000 caracteres.',
    },
  },
  controls: {
    cancel: 'Cancelar',
    attention: 'Atención',
    management: 'Gestión',
    agentNote: {
      open: 'Te asignaron este ticket. Inicia la atención para pasarlo a En progreso.',
      in_progress:
        'Eres responsable de este ticket. Al resolverlo ya no se podrán agregar comentarios; solo un administrador puede reabrirlo.',
      resolved: 'El ticket está resuelto. Solo un administrador puede reabrirlo.',
    },
    actions: {
      start: 'Iniciar atención',
      resolve: 'Marcar como resuelto',
      returnToOpen: 'Devolver a Abierto',
      reopen: 'Reabrir ticket',
    },
    assignee: {
      label: 'Responsable',
      none: 'Sin responsable',
      option: '{{name}} ({{role}})',
      roles: { agent: 'agente', admin: 'administrador' },
      submit: 'Asignar',
      loading: 'Cargando responsables…',
      hint: {
        open: 'Solo cuentas de agente o administrador pueden ser responsables.',
        in_progress: 'En progreso no admite quitar al responsable.',
        resolved: 'Para reasignar, primero reabre el ticket.',
      },
    },
    priority: { label: 'Prioridad', submit: 'Cambiar' },
    status: {
      label: 'Estado',
      hint: {
        openUnassigned: 'Asigna un responsable para pasar el ticket a En progreso.',
        openAssigned: 'Inicia la atención cuando el responsable comience a trabajar.',
        in_progress:
          'Devolver a Abierto conserva al responsable; después puedes quitarlo o reasignarlo.',
        resolved: 'Al reabrir vuelve a Abierto y conserva al responsable.',
      },
    },
    confirmResolve: {
      title: '¿Marcar el ticket #{{id}} como resuelto?',
      description: 'Ya no se podrán agregar comentarios. Solo un administrador podrá reabrirlo.',
      confirm: 'Resolver',
    },
    confirmReopen: {
      title: '¿Reabrir el ticket #{{id}}?',
      description:
        'Volverá a Abierto, se borrará la fecha de resolución y {{assignee}} seguirá como responsable.',
      descriptionUnassigned: 'Volverá a Abierto y se borrará la fecha de resolución.',
      confirm: 'Reabrir',
    },
    done: {
      started: 'Atención iniciada.',
      resolved: 'Ticket marcado como resuelto.',
      returned: 'Ticket devuelto a Abierto.',
      reopened: 'Ticket reabierto.',
      priority: 'Prioridad cambiada a {{priority}}.',
      assigned: 'Responsable actualizado: {{name}}.',
      unassigned: 'Responsable quitado.',
    },
    conflict: {
      title: 'Alguien actualizó este ticket mientras lo editabas.',
      detail: 'No aplicamos tu cambio. Revisa la información vigente y vuelve a intentarlo.',
      refresh: 'Ver información actualizada',
    },
    forbidden:
      'No se pudo aplicar el cambio: ya no tienes permiso sobre este ticket. Actualizamos la página con la información vigente.',
    unexpected: 'No pudimos aplicar el cambio. Inténtalo de nuevo en unos momentos.',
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
