<?php

namespace App\Http\Resources\MasterData;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProvinsiResource extends JsonResource
{

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kode' => trim((string) $this->kode),
            'nama' => $this->nama,
            'kode_bps' => $this->kode_bps,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'kabupaten_count' => $this->whenCounted('kabupaten'),
            'kabupaten' => KabupatenResource::collection($this->whenLoaded('kabupaten')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
