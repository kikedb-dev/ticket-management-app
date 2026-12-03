<?php

// Mensajes de error propios de la aplicación. No los genera laravel-lang.

return [
    'unauthenticated' => 'Debes iniciar sesión para continuar.',
    'session_expired' => 'Tu sesión expiró. Vuelve a iniciar sesión.',
    'forbidden' => 'No tienes permiso para realizar esta acción.',
    'not_found' => 'No encontramos lo que buscas o no tienes acceso.',
    'version_conflict' => 'Alguien actualizó este ticket mientras lo editabas. Revisa la información vigente y vuelve a intentarlo.',
    'assignee_on_resolved' => 'No se puede cambiar el responsable de un ticket resuelto. Reábrelo primero.',
    'assignee_required_in_progress' => 'Un ticket en progreso debe tener responsable.',
    'status_transition_not_allowed' => 'Este cambio de estado no está permitido desde el estado actual del ticket.',
    'status_requires_assignee' => 'El ticket necesita un responsable antes de pasar a este estado.',
];
