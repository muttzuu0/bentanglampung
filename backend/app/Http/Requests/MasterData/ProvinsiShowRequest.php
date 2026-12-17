<?php

namespace App\Http\Requests\MasterData;

use App\Http\Requests\ApiRequest;
use Illuminate\Validation\Rule;

class ProvinsiShowRequest extends ApiRequest
{

    public function rules(): array
    {
        return [
            'id' => [
                'required',
                'integer',
                Rule::exists('master_data.provinsi', 'id')->whereNull('deleted_at'),
            ],
        ];
    }

    protected function validationData(): array
    {
        return [
            ...parent::validationData(),
            'id' => $this->route('id'),
        ];
    }
}
