<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateLocaleRequest;
use App\Http\Resources\UserResource;
use App\Models\User;

/**
 * Guarda el idioma de trabajo de la cuenta con sesión iniciada (RF-16).
 */
class CurrentUserLocaleController extends Controller
{
    public function __invoke(UpdateLocaleRequest $request): UserResource
    {
        /** @var User $user */
        $user = $request->user();

        $user->locale = Locale::from($request->string('locale')->toString());
        $user->save();

        app()->setLocale($user->locale->value);

        return new UserResource($user);
    }
}
