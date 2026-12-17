<?php

namespace App\Http\Resources\MasterData;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DesaResource extends JsonResource
{

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kecamatan_id' => $this->kecamatan_id,
            'kode' => trim((string) $this->kode),
            'nama' => $this->nama,
            'tipologi' => $this->tipologi,
            'luas_ha' => $this->luas_ha,
            'kode_bps' => $this->kode_bps,
            'status_desa' => $this->status_desa,
            'kode_pos' => $this->kode_pos,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'aktif' => $this->aktif,
            'kecamatan' => KecamatanResource::make($this->whenLoaded('kecamatan')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
