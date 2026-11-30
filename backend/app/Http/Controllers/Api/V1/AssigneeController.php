<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\AssigneeResource;
use App\Models\User;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Cuentas que pueden ser responsables (agentes y administradores), ordenadas por nombre.
 */
class AssigneeController extends Controller
{
    public function __invoke(): AnonymousResourceCollection
    {
        $assignees = User::query()
            ->whereIn('role', [UserRole::Agent, UserRole::Admin])
            ->orderBy('name')
            ->orderBy('id')
            ->get(['id', 'name', 'role']);

        return AssigneeResource::collection($assignees);
    }
}
