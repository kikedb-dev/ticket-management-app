<?php

namespace App\Http\Requests;

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Parámetros del listado de tickets (RF-04, RF-10, RN-14). Valores fuera de la lista permitida responden 422.
 */
class ListTicketsRequest extends FormRequest
{
    public const DEFAULT_PER_PAGE = 20;

    public const MAX_PER_PAGE = 100;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * status y priority llegan separados por comas; se validan como listas.
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'statuses' => $this->splitList('status'),
            'priorities' => $this->splitList('priority'),
        ]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:150'],
            'statuses' => ['array'],
            'statuses.*' => [Rule::enum(TicketStatus::class)],
            'priorities' => ['array'],
            'priorities.*' => [Rule::enum(TicketPriority::class)],
            'assignee' => ['nullable', 'regex:/^(none|[1-9]\d*)$/'],
            'view' => ['nullable', Rule::in(['mine', 'assigned'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_PER_PAGE],
        ];
    }

    /**
     * @return array{q?: string|null, statuses?: list<string>, priorities?: list<string>, assignee?: string|null, view?: string|null}
     */
    public function filters(): array
    {
        /** @var array{q?: string|null, statuses?: list<string>, priorities?: list<string>, assignee?: string|null, view?: string|null} */
        return $this->safe()->only(['q', 'statuses', 'priorities', 'assignee', 'view']);
    }

    public function perPage(): int
    {
        return $this->integer('per_page', self::DEFAULT_PER_PAGE);
    }

    /**
     * @return list<string>
     */
    private function splitList(string $key): array
    {
        $value = $this->query($key);

        if (! is_string($value) || trim($value) === '') {
            return [];
        }

        return array_values(array_filter(array_map('trim', explode(',', $value)), fn (string $item): bool => $item !== ''));
    }
}
