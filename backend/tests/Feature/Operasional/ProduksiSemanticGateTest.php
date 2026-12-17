<?php

namespace Tests\Feature\Operasional;

use App\Models\Operasional\Produksi;
use App\Http\Resources\Operasional\ProduksiResource;
use App\Services\Publishing\DatasetPublisherRegistry;
use App\Enums\DatasetReadiness;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

class ProduksiSemanticGateTest extends TestCase
{
    public function test_unresolved_metrics_are_not_rendered_as_jumlah()
    {
        $model = new Produksi([
            'jumlah' => null,
            'satuan' => null,
            'metrics' => [
                'col_08' => '500', // Unresolved metric
            ]
        ]);

        $request = Request::create('/api/produksi', 'GET');
        $resource = (new ProduksiResource($model))->toArray($request);

        // col_08 is preserved in JSONB and exposed, but NOT as jumlah
        $this->assertArrayHasKey('col_08', $resource);
        $this->assertEquals('500', $resource['col_08']);
        $this->assertNull($resource['jumlah'] ?? null);
    }

    public function test_peternakan_col_07_is_not_rendered_as_populasi()
    {
        $model = new Produksi([
            'metrics' => [
                'col_07_unresolved' => '1.148',
            ]
        ]);

        $request = Request::create('/api/produksi', 'GET');
        $resource = (new ProduksiResource($model))->toArray($request);

        $this->assertArrayNotHasKey('populasi', $resource);
        $this->assertArrayNotHasKey('ekor', $resource);
        $this->assertArrayHasKey('col_07_unresolved', $resource);
    }

    public function test_dataset_readiness_is_ready()
    {
        /** @var DatasetPublisherRegistry $registry */
        $registry = app(DatasetPublisherRegistry::class);
        
        // Ensure Produksi is READY
        $status = $registry->getStatus('PRODUKSI');
        $this->assertEquals(DatasetReadiness::READY, $status);
    }
}
