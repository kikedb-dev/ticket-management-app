<?php

namespace App\Http\Requests;

use App\Enums\TicketPriority;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Cambio de prioridad (RF-07). La versión es obligatoria (DEC-011).
 */
class ChangeTicketPriorityRequest extends FormRequest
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
            'priority' => ['required', 'string', Rule::enum(TicketPriority::class)],
            'version' => ['required', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'priority' => __('fields.priority'),
            'version' => __('fields.version'),
        ];
    }

    public function priority(): TicketPriority
    {
        return TicketPriority::from($this->string('priority')->value());
    }
}
