<?php

namespace App\Exceptions;

use App\Http\Middleware\SetLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

/**
 * La versión enviada por la interfaz ya no coincide con la del ticket: otra persona lo modificó
 * antes. No se aplica ningún cambio (DEC-011). Responde 409 con la versión vigente.
 */
class TicketVersionConflict extends RuntimeException
{
    public function __construct(public readonly int $currentVersion)
    {
        parent::__construct('Ticket version conflict.');
    }

    public function render(Request $request): JsonResponse
    {
        SetLocale::applyFor($request);

        return response()->json([
            'message' => __('errors.version_conflict'),
            'current_version' => $this->currentVersion,
        ], 409);
    }
}
