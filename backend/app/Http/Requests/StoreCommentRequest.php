<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Nuevo comentario (RF-09, RN-08, RN-09). Laravel recorta los espacios de los extremos antes
 * de validar, así que un cuerpo compuesto solo por espacios llega vacío y no pasa "required".
 * El texto se guarda tal cual: la interfaz lo muestra como texto plano, sin interpretar HTML.
 */
class StoreCommentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'max:5000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'body' => __('fields.body'),
        ];
    }
}
