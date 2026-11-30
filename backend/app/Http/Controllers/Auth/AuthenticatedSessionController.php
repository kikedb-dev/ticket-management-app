<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

/**
 * Inicio y cierre de sesión de la SPA con cookies (RF-01, DEC-003).
 */
class AuthenticatedSessionController extends Controller
{
    /**
     * Inicia sesión y regenera el identificador de sesión.
     */
    public function store(LoginRequest $request): UserResource
    {
        $request->authenticate();
        $request->session()->regenerate();

        return new UserResource($request->user());
    }

    /**
     * Cierra la sesión, la invalida en el servidor y renueva el token CSRF.
     */
    public function destroy(Request $request): Response
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
