<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListCommentsRequest;
use App\Http\Requests\StoreCommentRequest;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Comentarios de un ticket (RF-09). Leer: quien ve el ticket (TicketPolicy::view).
 * Comentar: participantes en tickets no resueltos (TicketPolicy::comment, RN-08).
 *
 * Comentar no modifica el ticket ni su versión, y no registra actividad (DEC-006).
 */
class TicketCommentController extends Controller
{
    public function index(ListCommentsRequest $request, Ticket $ticket): AnonymousResourceCollection
    {
        $comments = $ticket->comments()
            ->with('author:id,name,role')
            ->orderBy('created_at')
            ->orderBy('id')
            ->paginate($request->perPage())
            ->withQueryString();

        return CommentResource::collection($comments);
    }

    public function store(StoreCommentRequest $request, Ticket $ticket): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $comment = new Comment(['body' => $request->string('body')->value()]);
        $comment->ticket()->associate($ticket);
        $comment->author()->associate($user);
        $comment->save();

        return (new CommentResource($comment))
            ->response()
            ->setStatusCode(201);
    }
}
