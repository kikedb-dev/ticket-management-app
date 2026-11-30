<?php

use App\Http\Controllers\Auth\AuthenticatedSessionController;
use Illuminate\Support\Facades\Route;

// La interfaz vive en frontend/ (DEC-001). Aquí solo están las rutas de sesión de la SPA,
// que usan cookies y CSRF. El contrato está en docs/api.md.

Route::post('/login', [AuthenticatedSessionController::class, 'store'])->name('login');

Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');
