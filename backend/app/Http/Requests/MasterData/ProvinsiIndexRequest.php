<?php

namespace App\Http\Requests\MasterData;

use App\Http\Requests\ApiRequest;
use App\Http\Requests\MasterData\Concerns\ValidatesMasterDataIndex;

class ProvinsiIndexRequest extends ApiRequest
{
    use ValidatesMasterDataIndex;

    public function rules(): array
    {
        return [
            ...$this->paginationSearchAndSortingRules([
                'id',
                'kode',
                'nama',
                'kode_bps',
                'created_at',
                'updated_at',
            ]),
            'kode' => ['sometimes', 'nullable', 'string', 'max:2'],
            'kode_bps' => ['sometimes', 'nullable', 'string', 'max:10'],
        ];
    }
}
