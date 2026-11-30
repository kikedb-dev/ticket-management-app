<?php

namespace App\Http\Middleware;

use App\Enums\Locale;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Aplica el idioma de la cuenta en cada solicitud; sin sesión, español (RF-16, RN-15, DEC-010).
 */
class SetLocale
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        self::applyFor($request);

        return $next($request);
    }

    /**
     * Fija el idioma de la aplicación según la cuenta de la solicitud.
     * También se usa al traducir errores que ocurren antes de este middleware (por ejemplo, 419).
     */
    public static function applyFor(Request $request): void
    {
        $user = $request->user();

        app()->setLocale($user instanceof User ? $user->locale->value : Locale::Es->value);
    }
}
