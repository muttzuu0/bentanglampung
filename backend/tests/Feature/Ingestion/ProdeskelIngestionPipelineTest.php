<?php

namespace Tests\Feature\Ingestion;

use Tests\TestCase;
use App\Services\Ingestion\ProdeskelIngestionPipeline;
use Illuminate\Support\Facades\DB;

class ProdeskelIngestionPipelineTest extends TestCase
{
    protected ProdeskelIngestionPipeline $pipeline;

    protected function setUp(): void
    {
        parent::setUp();
        $this->pipeline = app(ProdeskelIngestionPipeline::class);
    }

    /**
     * Test single dataset dry-run does NOT insert staging rows.
     */
    public function test_dry_run_does_not_mutate_database(): void
    {
        $rawRowsBefore = DB::table('staging.raw_rows')->count();
        $parsedRowsBefore = DB::table('staging.parsed_rows')->count();
        $runsBefore = DB::table('staging.ingestion_runs')->count();

        $report = $this->pipeline->run(true, 'kependudukan_penduduk_kk');

        $this->assertTrue($report['is_dry_run']);
        $this->assertEquals('validated', $report['status']);
        $this->assertGreaterThan(0, $report['source_row_count']);
        $this->assertTrue($report['conservation_check']['is_conserved']);

        // Assert zero staging database writes
        $this->assertEquals($rawRowsBefore, DB::table('staging.raw_rows')->count());
        $this->assertEquals($parsedRowsBefore, DB::table('staging.parsed_rows')->count());
        $this->assertEquals($runsBefore, DB::table('staging.ingestion_runs')->count());
    }

    /**
     * Test pending dataset staging preserves positional unknown fields without guessing.
     */
    public function test_pending_dataset_staging(): void
    {
        $report = $this->pipeline->run(true, 'keuangan_apbdesa');

        $this->assertTrue($report['is_dry_run']);
        $this->assertEquals(1, $report['source_file_count']);
        $this->assertGreaterThan(0, $report['pending_row_count']);

        // Verify row conservation
        $this->assertTrue($report['conservation_check']['is_conserved']);
    }

    /**
     * Test representative dataset contracts (Section 55).
     */
    public function test_representative_dataset_contracts(): void
    {
        $representativeKeys = [
            'kependudukan_penduduk_kk',
            'kependudukan_mata_pencaharian',
            'kesehatan_sanitasi',
            'kesehatan_sumber_air',
            'pendidikan_sekolah',
            'infrastruktur_transportasi',
            'infrastruktur_irigasi',
            'ekonomi_tanaman_pangan',
            'pemerintahan_lembaga_pemerintahan',
        ];

        foreach ($representativeKeys as $key) {
            $report = $this->pipeline->run(true, $key);
            $this->assertEquals('validated', $report['status'], "Failed contract for dataset '{$key}'");
            $this->assertGreaterThan(0, $report['source_row_count'], "No rows read for '{$key}'");
            $this->assertTrue(
                $report['conservation_check']['is_conserved'],
                "Row conservation violated for '{$key}'"
            );
        }
    }

    /**
     * Test idempotency of ingestion (Section 57).
     * Running the same source twice produces stable row hashes and distinct run records.
     */
    public function test_ingestion_idempotency_and_hash_stability(): void
    {
        // Run 1
        $run1 = $this->pipeline->run(false, 'kependudukan_penduduk_kk');
        $this->assertEquals('completed', $run1['status']);

        // Run 2
        $run2 = $this->pipeline->run(false, 'kependudukan_penduduk_kk');
        $this->assertEquals('completed', $run2['status']);

        // Distinct run IDs
        $this->assertNotEquals($run1['run_id'], $run2['run_id']);

        // Assert row hashes for run 1 vs run 2 are identical sets
        $hashes1 = DB::table('staging.raw_rows')
            ->where('ingestion_run_id', $run1['run_id'])
            ->orderBy('source_row_index')
            ->pluck('raw_content_hash')
            ->toArray();

        $hashes2 = DB::table('staging.raw_rows')
            ->where('ingestion_run_id', $run2['run_id'])
            ->orderBy('source_row_index')
            ->pluck('raw_content_hash')
            ->toArray();

        $this->assertCount(count($hashes1), $hashes2);
        $this->assertEquals($hashes1, $hashes2, "Row content hashes should be 100% deterministic across runs");
    }

    /**
     * Test zero operational mutation baseline.
     */
    public function test_operational_tables_remain_unmutated(): void
    {
        $operationalRowsBefore = DB::table('operasional.v2_sosial_penduduk_kk')->count();
        $this->pipeline->run(true, 'kependudukan_penduduk_kk');
        $this->assertEquals($operationalRowsBefore, DB::table('operasional.v2_sosial_penduduk_kk')->count());
    }
}

