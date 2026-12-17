<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\System\DatasetRegistry;
use App\Services\Publication\CanonicalPublicationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CanonicalPublicationTest extends TestCase
{
    protected string $ingestionRunId = CanonicalPublicationService::DEFAULT_INGESTION_RUN_ID;

    protected function setUp(): void
    {
        parent::setUp();
    }

    /**
     * Test 1: Staging candidates and quarantine integrity match expected preflight baseline
     */
    public function test_staging_candidates_and_quarantine_integrity(): void
    {
        $candidateCount = DB::table('staging.parsed_rows')
            ->where('ingestion_run_id', $this->ingestionRunId)
            ->where('publication_status', 'PUBLISH_CANDIDATE')
            ->count();

        $this->assertEquals(186863, $candidateCount, "PUBLISH_CANDIDATE rows must match exactly 186,863");

        $conflictCount = DB::table('staging.parsed_rows')
            ->where('ingestion_run_id', $this->ingestionRunId)
            ->where('publication_status', 'CONFLICT_REVIEW_REQUIRED')
            ->count();

        $this->assertEquals(66, $conflictCount, "Quarantined true conflict rows must match exactly 66");
    }

    /**
     * Test 2: Pariwisata target table safely maps to operasional.sosial_pariwisata
     * to avoid colliding with protected legacy table operasional.pariwisata
     */
    public function test_pariwisata_target_table_is_isolated_from_legacy(): void
    {
        $reg = DatasetRegistry::where('dataset_key', 'sosial_budaya_pariwisata')->firstOrFail();
        
        $this->assertEquals('sosial_pariwisata', $reg->canonical_target_table);
        $this->assertTrue(Schema::hasTable('operasional.sosial_pariwisata'));
        $this->assertTrue(Schema::hasTable('operasional.pariwisata'), "Legacy operasional.pariwisata must remain");
    }

    /**
     * Test 3: Central canonical fact index and provenance schema validation
     */
    public function test_central_canonical_fact_index_and_provenance_schema(): void
    {
        $this->assertTrue(Schema::hasTable('system.canonical_publication_runs'));
        $this->assertTrue(Schema::hasTable('system.canonical_publication_datasets'));
        $this->assertTrue(Schema::hasTable('system.canonical_publication_state'));
        $this->assertTrue(Schema::hasTable('system.canonical_fact_index'));
        $this->assertTrue(Schema::hasTable('system.canonical_fact_provenance'));

        $factIndexCols = Schema::getColumnListing('system.canonical_fact_index');
        $this->assertContains('id', $factIndexCols);
        $this->assertContains('publication_run_id', $factIndexCols);
        $this->assertContains('dataset_key', $factIndexCols);
        $this->assertContains('target_table', $factIndexCols);
        $this->assertContains('canonical_fact_id', $factIndexCols);
        $this->assertContains('natural_key_hash', $factIndexCols);
        $this->assertContains('parsed_payload_hash', $factIndexCols);

        $provCols = Schema::getColumnListing('system.canonical_fact_provenance');
        $this->assertContains('id', $provCols);
        $this->assertContains('fact_index_id', $provCols);
        $this->assertContains('staging_raw_row_id', $provCols);
        $this->assertContains('staging_parsed_row_id', $provCols);
        $this->assertContains('source_path', $provCols);
        $this->assertContains('source_row_index', $provCols);
        $this->assertContains('raw_content_hash', $provCols);
    }

    /**
     * Test 4: Deduplication logic on pendidikan_sekolah (known 28 duplicates)
     */
    public function test_single_dataset_deduplication_and_provenance_links(): void
    {
        ini_set('memory_limit', '1024M');
        $service = app(CanonicalPublicationService::class);
        $report = $service->publish($this->ingestionRunId, true, 'pendidikan_sekolah');

        $this->assertEquals('validated', $report['status']);
        $this->assertEquals(7738, $report['candidate_staging_rows']);
        $this->assertEquals(7710, $report['canonical_fact_rows']);
        $this->assertEquals(28, $report['duplicate_rows_collapsed']);
        $this->assertEquals(7738, $report['provenance_link_rows']);
        $this->assertTrue($report['reconciliation_check']['candidate_equals_facts_plus_duplicates']);
        $this->assertTrue($report['reconciliation_check']['provenance_equals_candidates']);
    }

    /**
     * Test 5: Qualitative attributes retain string values and are not coerced into numbers
     */
    public function test_qualitative_attribute_preservation_in_keamanan(): void
    {
        $rows = DB::table('staging.parsed_rows')
            ->where('ingestion_run_id', $this->ingestionRunId)
            ->where('dataset_key', 'kelembagaan_lembaga_keamanan')
            ->where('publication_status', 'PUBLISH_CANDIDATE')
            ->limit(20)
            ->get();

        $this->assertNotEmpty($rows);
        foreach ($rows as $r) {
            $attrs = json_decode($r->attributes, true);
            $this->assertArrayHasKey('pos_kamling_status', $attrs);
            $this->assertIsString($attrs['pos_kamling_status']);
            $this->assertContains($attrs['pos_kamling_status'], ['Ada', 'Tidak Ada']);
        }
    }

    /**
     * Test 6: Legacy 52 tables remain untouched (190,333 rows baseline)
     */
    public function test_legacy_52_tables_are_intact(): void
    {
        $baselinePath = base_path('../scratch/legacy_52_baseline.json');
        if (!file_exists($baselinePath)) {
            $this->markTestSkipped('Legacy baseline file not found');
        }

        $baseline = json_decode(file_get_contents($baselinePath), true);
        $this->assertCount(52, $baseline);

        $currentTotal = 0;
        foreach ($baseline as $tableName => $meta) {
            $count = DB::table("operasional.{$tableName}")->count();
            $this->assertEquals($meta['row_count'], $count, "Table operasional.{$tableName} row count must not change");
            $currentTotal += $count;
        }

        $this->assertEquals(190333, $currentTotal);
    }
}
