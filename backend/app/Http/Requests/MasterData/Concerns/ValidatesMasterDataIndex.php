<?php

namespace App\Http\Requests\MasterData\Concerns;

use Illuminate\Validation\Rule;

trait ValidatesMasterDataIndex
{

    protected function paginationSearchAndSortingRules(array $sortableColumns): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['sometimes', 'nullable', 'string', 'max:150'],
            'sort_by' => ['sometimes', 'string', Rule::in($sortableColumns)],
            'sort_direction' => ['sometimes', 'string', Rule::in(['asc', 'desc'])],
        ];
    }
}
