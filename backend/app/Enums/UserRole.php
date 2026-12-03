<?php

namespace App\Enums;

/**
 * Rol único de cada cuenta (DEC-002).
 */
enum UserRole: string
{
    case User = 'user';
    case Agent = 'agent';
    case Admin = 'admin';

    /**
     * Indica si el rol puede ser responsable de un ticket (RN-03).
     */
    public function canBeAssignee(): bool
    {
        return $this !== self::User;
    }
}
