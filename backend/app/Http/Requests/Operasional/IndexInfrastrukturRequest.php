<?php

namespace App\Http\Requests\Operasional;

use App\Http\Requests\ApiRequest;

class IndexInfrastrukturRequest extends ApiRequest
{

    public function rules(): array
    {
        return [
            'tanggal_update' => 'sometimes|date',
            'search' => ['sometimes', 'nullable', 'string', 'max:255'],
            'page' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
            'sort_by' => ['sometimes', 'nullable', 'string'],
            'sort_direction' => ['sometimes', 'nullable', 'in:asc,desc'],
            'desa_id' => ['sometimes', 'nullable', 'uuid'],
            'kategori' => ['sometimes', 'nullable', 'string'],
            'indikator' => ['sometimes', 'nullable', 'string'],
        ];
    }
}
