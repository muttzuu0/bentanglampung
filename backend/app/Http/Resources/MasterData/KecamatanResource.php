<?php

namespace App\Http\Resources\MasterData;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KecamatanResource extends JsonResource
{

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kabupaten_id' => $this->kabupaten_id,
            'kode' => trim((string) $this->kode),
            'nama' => $this->nama,
            'kode_bps' => $this->kode_bps,
            'luas_km2' => $this->luas_km2,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'desa_count' => $this->whenCounted('desa'),
            'kabupaten' => KabupatenResource::make($this->whenLoaded('kabupaten')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
