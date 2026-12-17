<?php

namespace App\Http\Requests\Operasional;

use App\Http\Requests\ApiRequest;

class IndexProduksiRequest extends ApiRequest
{

    public function rules(): array
    {
        return [
            'search' => ['sometimes', 'nullable', 'string', 'max:255'],
            'page' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
            'sort_by' => ['sometimes', 'nullable', 'string'],
            'sort_direction' => ['sometimes', 'nullable', 'in:asc,desc'],
            'desa_id' => ['sometimes', 'nullable', 'uuid'],
            'tanggal_update' => ['sometimes', 'nullable', 'date'],
            'tahun' => ['sometimes', 'nullable', 'string'],
            'kategori' => ['sometimes', 'nullable', 'string'],
            'komoditas' => ['sometimes', 'nullable', 'string'],
            'has_jumlah' => ['sometimes', 'nullable', 'boolean'],
        ];
    }
}
