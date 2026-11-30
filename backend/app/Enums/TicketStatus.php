<?php

namespace App\Enums;

/**
 * Estados del ticket. Transiciones en RN-04 y RN-05.
 */
enum TicketStatus: string
{
    case Open = 'open';
    case InProgress = 'in_progress';
    case Resolved = 'resolved';
}
