<?php

use App\Http\Middleware\SetLocale;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Sesiones con cookie para la SPA propia en las rutas de la API (DEC-003).
        $middleware->statefulApi();

        // Idioma de la cuenta en cada solicitud (DEC-010).
        $middleware->appendToGroup('web', SetLocale::class);
        $middleware->appendToGroup('api', SetLocale::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // 401 traducido: Laravel no traduce este mensaje por sí solo.
        $exceptions->render(function (AuthenticationException $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            SetLocale::applyFor($request);

            return response()->json(['message' => __('errors.unauthenticated')], 401);
        });

        // 419 traducido. El control CSRF ocurre antes del middleware de idioma, por eso se aplica aquí.
        $exceptions->render(function (HttpException $exception, Request $request) {
            if ($exception->getStatusCode() !== 419 || (! $request->is('api/*') && ! $request->expectsJson())) {
                return null;
            }

            SetLocale::applyFor($request);

            return response()->json(['message' => __('errors.session_expired')], 419);
        });
    })->create();
