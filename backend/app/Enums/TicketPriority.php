<?php

namespace App\Enums;

/**
 * Prioridades del ticket. Todo ticket nace en Medium (RN-02).
 */
enum TicketPriority: string
{
    case Low = 'low';
    case Medium = 'medium';
    case High = 'high';
}
