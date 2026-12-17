<?php

namespace App\Http\Resources\Operasional;

use App\Http\Resources\MasterData\DesaResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FasilitasPendidikanResource extends JsonResource
{

    public function toArray(Request $request): array
    {
        return array_merge(parent::toArray($request), [
            'desa' => $this->whenLoaded('desa', fn () => DesaResource::make($this->desa)),
        ]);
    }
}
