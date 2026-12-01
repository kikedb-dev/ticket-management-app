<?php

namespace App\Policies;

use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;

/**
 * Permisos sobre tickets según rol y relación con el ticket (matriz de docs/requirements.md).
 *
 * La Policy decide quién puede actuar. Las reglas de estado (por ejemplo, no resolver un
 * ticket abierto o no reasignar uno resuelto) las validan las operaciones de E3 y responden 422.
 * La excepción es comentar, cuya restricción a tickets no resueltos forma parte de la matriz.
 */
class TicketPolicy
{
    /**
     * Todas las cuentas pueden listar; el listado se limita con Ticket::visibleTo().
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin()
            || $this->isRequester($user, $ticket)
            || $this->isAssignedAgent($user, $ticket);
    }

    public function create(User $user): bool
    {
        return true;
    }

    /**
     * Propios para solicitantes; propios o asignados para agentes; todos para administradores.
     * Nunca en tickets resueltos (RN-08).
     */
    public function comment(User $user, Ticket $ticket): bool
    {
        return $ticket->status !== TicketStatus::Resolved && $this->view($user, $ticket);
    }

    /**
     * Asignar, reasignar o quitar responsable (RN-03, RN-06).
     */
    public function assign(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin();
    }

    public function changePriority(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin();
    }

    /**
     * Cambiar el estado en general: el agente responsable o un administrador (RF-06).
     * La transición concreta la deciden advanceStatus, returnToOpen y reopen.
     */
    public function changeStatus(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin() || $this->isAssignedAgent($user, $ticket);
    }

    /**
     * Avanzar abierto → en progreso → resuelto: el agente responsable o un administrador (RN-04).
     */
    public function advanceStatus(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin() || $this->isAssignedAgent($user, $ticket);
    }

    /**
     * Devolver un ticket en progreso a abierto (RN-04, DEC-012).
     */
    public function returnToOpen(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin();
    }

    /**
     * Reabrir un ticket resuelto (RN-05).
     */
    public function reopen(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin();
    }

    /**
     * Historial operativo (RF-14).
     */
    public function viewHistory(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin();
    }

    /**
     * El MVP no edita título ni descripción (RN-11).
     */
    public function update(User $user, Ticket $ticket): bool
    {
        return false;
    }

    /**
     * El MVP no elimina tickets (RN-11).
     */
    public function delete(User $user, Ticket $ticket): bool
    {
        return false;
    }

    private function isRequester(User $user, Ticket $ticket): bool
    {
        return $ticket->requester_id === $user->id;
    }

    private function isAssignedAgent(User $user, Ticket $ticket): bool
    {
        return $user->isAgent() && $ticket->assignee_id === $user->id;
    }
}
