<?php

namespace App\Http\Requests;

use App\Enums\UserRole;
use Illuminate\Database\Query\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Asignación de responsable (RN-03). El destino debe ser una cuenta agente o administradora;
 * null quita el responsable. La versión es obligatoria (DEC-011).
 */
class AssignTicketRequest extends FormRequest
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
            'assignee_id' => [
                'present',
                'nullable',
                'integer',
                Rule::exists('users', 'id')->where(fn (Builder $query) => $query->whereIn('role', [
                    UserRole::Agent->value,
                    UserRole::Admin->value,
                ])),
            ],
            'version' => ['required', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'assignee_id' => __('fields.assignee'),
            'version' => __('fields.version'),
        ];
    }

    public function assigneeId(): ?int
    {
        return $this->input('assignee_id') === null ? null : $this->integer('assignee_id');
    }
}
