<?php

namespace App\Http\Resources\MasterData;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KabupatenResource extends JsonResource
{

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'provinsi_id' => $this->provinsi_id,
            'kode' => trim((string) $this->kode),
            'nama' => $this->nama,
            'kode_bps' => $this->kode_bps,
            'ibukota' => $this->ibukota,
            'luas_km2' => $this->luas_km2,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'kecamatan_count' => $this->whenCounted('kecamatan'),
            'provinsi' => ProvinsiResource::make($this->whenLoaded('provinsi')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
