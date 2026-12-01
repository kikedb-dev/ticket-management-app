<?php

use App\Http\Controllers\Api\V1\AssigneeController;
use App\Http\Controllers\Api\V1\CurrentUserController;
use App\Http\Controllers\Api\V1\CurrentUserLocaleController;
use App\Http\Controllers\Api\V1\TicketActivityController;
use App\Http\Controllers\Api\V1\TicketAssigneeController;
use App\Http\Controllers\Api\V1\TicketCommentController;
use App\Http\Controllers\Api\V1\TicketController;
use App\Http\Controllers\Api\V1\TicketPriorityController;
use App\Http\Controllers\Api\V1\TicketStatusController;
use App\Models\Ticket;
use Illuminate\Support\Facades\Route;

// API de negocio versionada. El contrato de cada endpoint está en docs/api.md.

Route::prefix('v1')->name('api.v1.')->middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', CurrentUserController::class)->name('me');
    Route::patch('/me/locale', CurrentUserLocaleController::class)->name('me.locale');

    Route::get('/tickets', [TicketController::class, 'index'])
        ->can('viewAny', Ticket::class)
        ->name('tickets.index');
    Route::post('/tickets', [TicketController::class, 'store'])
        ->can('create', Ticket::class)
        ->name('tickets.store');
    Route::get('/tickets/{ticket}', [TicketController::class, 'show'])
        ->can('view', 'ticket')
        ->name('tickets.show');
    Route::put('/tickets/{ticket}/assignee', TicketAssigneeController::class)
        ->can('assign', 'ticket')
        ->name('tickets.assignee');
    Route::put('/tickets/{ticket}/status', TicketStatusController::class)
        ->can('changeStatus', 'ticket')
        ->name('tickets.status');
    Route::put('/tickets/{ticket}/priority', TicketPriorityController::class)
        ->can('changePriority', 'ticket')
        ->name('tickets.priority');
    Route::get('/tickets/{ticket}/comments', [TicketCommentController::class, 'index'])
        ->can('view', 'ticket')
        ->name('tickets.comments.index');
    Route::post('/tickets/{ticket}/comments', [TicketCommentController::class, 'store'])
        ->can('comment', 'ticket')
        ->name('tickets.comments.store');
    Route::get('/tickets/{ticket}/activities', TicketActivityController::class)
        ->can('viewHistory', 'ticket')
        ->name('tickets.activities.index');

    Route::get('/assignees', AssigneeController::class)
        ->can('list-assignees')
        ->name('assignees.index');
});
