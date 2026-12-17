<?php

namespace App\Http\Requests\MasterData;

use App\Http\Requests\ApiRequest;
use App\Http\Requests\MasterData\Concerns\ValidatesMasterDataIndex;
use Illuminate\Validation\Rule;

class KecamatanIndexRequest extends ApiRequest
{
    use ValidatesMasterDataIndex;

    public function rules(): array
    {
        return [
            ...$this->paginationSearchAndSortingRules([
                'id',
                'kabupaten_id',
                'kode',
                'nama',
                'kode_bps',
                'luas_km2',
                'created_at',
                'updated_at',
            ]),
            'kabupaten_id' => [
                'sometimes',
                'integer',
                Rule::exists('master_data.kabupaten', 'id')->whereNull('deleted_at'),
            ],
            'kode' => ['sometimes', 'nullable', 'string', 'max:6'],
            'kode_bps' => ['sometimes', 'nullable', 'string', 'max:10'],
        ];
    }
}
