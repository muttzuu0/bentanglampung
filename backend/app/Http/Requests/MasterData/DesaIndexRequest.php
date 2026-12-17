<?php

namespace App\Http\Requests\MasterData;

use App\Http\Requests\ApiRequest;
use App\Http\Requests\MasterData\Concerns\ValidatesMasterDataIndex;
use Illuminate\Validation\Rule;

class DesaIndexRequest extends ApiRequest
{
    use ValidatesMasterDataIndex;

    public function rules(): array
    {
        return [
            ...$this->paginationSearchAndSortingRules([
                'id',
                'kecamatan_id',
                'kode',
                'nama',
                'kode_bps',
                'status_desa',
                'kode_pos',
                'luas_ha',
                'aktif',
                'created_at',
                'updated_at',
            ]),
            'kecamatan_id' => [
                'sometimes',
                'integer',
                Rule::exists('master_data.kecamatan', 'id')->whereNull('deleted_at'),
            ],
            'kode' => ['sometimes', 'nullable', 'string', 'max:10'],
            'kode_bps' => ['sometimes', 'nullable', 'string', 'max:15'],
            'status_desa' => ['sometimes', 'nullable', 'string', 'max:30'],
            'kode_pos' => ['sometimes', 'nullable', 'string', 'max:10'],
            'aktif' => ['sometimes', 'boolean'],
        ];
    }
}
