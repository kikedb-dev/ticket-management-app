<?php

use App\Http\Controllers\Api\V1\CurrentUserController;
use App\Http\Controllers\Api\V1\CurrentUserLocaleController;
use Illuminate\Support\Facades\Route;

// API de negocio versionada. El contrato de cada endpoint está en docs/api.md.

Route::prefix('v1')->name('api.v1.')->middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', CurrentUserController::class)->name('me');
    Route::patch('/me/locale', CurrentUserLocaleController::class)->name('me.locale');
});
