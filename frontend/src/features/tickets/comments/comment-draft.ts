/**
 * Borrador del comentario a medio escribir, en sessionStorage (la memoria de esta pestaña).
 *
 * Si la sesión expira mientras alguien escribe, la aplicación lo lleva al inicio de sesión;
 * al volver al ticket, el borrador se restaura y no se pierde el texto.
 *
 * - La clave incluye la cuenta: otra persona que inicie sesión en la misma pestaña no lo ve.
 * - Se borra al publicar, al cerrar sesión y al cerrar la pestaña.
 * - Solo guarda el texto del comentario, nunca datos de la sesión.
 */
const PREFIX = 'comment-draft:'

function key(userId: number, ticketId: number): string {
  return `${PREFIX}${userId}:${ticketId}`
}

export function readDraft(userId: number, ticketId: number): string {
  try {
    return sessionStorage.getItem(key(userId, ticketId)) ?? ''
  } catch {
    // El navegador puede bloquear el almacenamiento (modo privado estricto): sin borrador.
    return ''
  }
}

export function saveDraft(userId: number, ticketId: number, text: string): void {
  try {
    if (text.trim() === '') {
      sessionStorage.removeItem(key(userId, ticketId))
    } else {
      sessionStorage.setItem(key(userId, ticketId), text)
    }
  } catch {
    // Sin almacenamiento disponible el formulario funciona igual, solo sin borrador.
  }
}

export function clearDraft(userId: number, ticketId: number): void {
  saveDraft(userId, ticketId, '')
}

/** Al cerrar sesión: borra los borradores de cualquier ticket. */
export function clearAllDrafts(): void {
  try {
    const keys = Array.from({ length: sessionStorage.length }, (_, index) =>
      sessionStorage.key(index),
    )
    for (const storedKey of keys) {
      if (storedKey?.startsWith(PREFIX)) {
        sessionStorage.removeItem(storedKey)
      }
    }
  } catch {
    // Nada que borrar si el almacenamiento no está disponible.
  }
}
