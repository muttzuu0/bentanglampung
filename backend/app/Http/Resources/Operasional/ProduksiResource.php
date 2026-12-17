<?php

namespace App\Http\Resources\Operasional;

use App\Http\Resources\MasterData\DesaResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProduksiResource extends JsonResource
{

    public function toArray(Request $request): array
    {
        $metrics = is_array($this->metrics) ? $this->metrics : [];

        $metrics = \Illuminate\Support\Arr::except($metrics, ['col_13', 'col_14', 'col_15']);

        $baseArray = parent::toArray($request);
        $baseArray['metrics'] = $metrics;

        if ($this->kategori === 'Tanaman Pangan') {
            $hasilPanen = $metrics['hasil_panen'] ?? 0;
            $luasLahan = $metrics['luas_lahan'] ?? 0;

            $baseArray['satuan'] = 'Ton';
            $baseArray['jumlah'] = null;

            if ($luasLahan > 0 && $hasilPanen >= 0) {

                $baseArray['jumlah'] = (float)$hasilPanen;
                if ($luasLahan > 0 && ($hasilPanen / $luasLahan) > 5000) {
                    $baseArray['anomaly_flag'] = 'EXTREME_RATIO';
                }
            }

            $metrics = \Illuminate\Support\Arr::except($metrics, ['nilai', 'biaya', 'keuntungan']);
            $baseArray['metrics'] = $metrics;
        }

        return array_merge($metrics, $baseArray, [
            'desa' => $this->whenLoaded('desa', fn () => DesaResource::make($this->desa)),
        ]);
    }
}
