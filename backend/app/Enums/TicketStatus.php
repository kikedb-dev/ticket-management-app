<?php

namespace App\Enums;

/**
 * Estados del ticket y sus transiciones (RN-04, RN-05).
 */
enum TicketStatus: string
{
    case Open = 'open';
    case InProgress = 'in_progress';
    case Resolved = 'resolved';

    /**
     * Estados a los que se puede pasar desde este estado.
     *
     * @return list<self>
     */
    public function transitions(): array
    {
        return match ($this) {
            self::Open => [self::InProgress],
            self::InProgress => [self::Resolved, self::Open],
            self::Resolved => [self::Open],
        };
    }

    /**
     * Habilidad de TicketPolicy que autoriza pasar de este estado a $target,
     * o null si la transición no existe.
     */
    public function abilityTo(self $target): ?string
    {
        return match ([$this, $target]) {
            [self::Open, self::InProgress], [self::InProgress, self::Resolved] => 'advanceStatus',
            [self::InProgress, self::Open] => 'returnToOpen',
            [self::Resolved, self::Open] => 'reopen',
            default => null,
        };
    }

    /**
     * Entrar a en progreso o resuelto exige responsable (RN-04).
     */
    public function requiresAssignee(): bool
    {
        return $this !== self::Open;
    }
}
