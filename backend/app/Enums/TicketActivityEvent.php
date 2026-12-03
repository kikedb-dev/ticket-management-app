<?php

namespace App\Enums;

/**
 * Eventos del historial operativo (DEC-006).
 */
enum TicketActivityEvent: string
{
    case Created = 'created';
    case AssigneeChanged = 'assignee_changed';
    case PriorityChanged = 'priority_changed';
    case StatusChanged = 'status_changed';
}
