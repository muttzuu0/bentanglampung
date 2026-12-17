<?php

namespace App\Http\Requests\MasterData;

use App\Http\Requests\ApiRequest;
use App\Http\Requests\MasterData\Concerns\ValidatesMasterDataIndex;
use Illuminate\Validation\Rule;

class KabupatenIndexRequest extends ApiRequest
{
    use ValidatesMasterDataIndex;

    public function rules(): array
    {
        return [
            ...$this->paginationSearchAndSortingRules([
                'id',
                'provinsi_id',
                'kode',
                'nama',
                'kode_bps',
                'ibukota',
                'luas_km2',
                'created_at',
                'updated_at',
            ]),
            'provinsi_id' => [
                'sometimes',
                'integer',
                Rule::exists('master_data.provinsi', 'id')->whereNull('deleted_at'),
            ],
            'kode' => ['sometimes', 'nullable', 'string', 'max:4'],
            'kode_bps' => ['sometimes', 'nullable', 'string', 'max:10'],
        ];
    }
}
