<?php

namespace App\Http\Requests;

use App\Enums\TicketStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Cambio de estado (RF-06). Aquí solo se valida el formato; si la transición está
 * permitida lo decide ChangeTicketStatus con el estado vigente. La versión es obligatoria (DEC-011).
 */
class ChangeTicketStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', 'string', Rule::enum(TicketStatus::class)],
            'version' => ['required', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'status' => __('fields.status'),
            'version' => __('fields.version'),
        ];
    }

    public function status(): TicketStatus
    {
        return TicketStatus::from($this->string('status')->value());
    }
}
