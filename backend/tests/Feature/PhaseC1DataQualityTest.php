<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\System\DatasetRegistry;
use App\Services\Ingestion\ProdeskelDateParser;
use App\Services\Ingestion\ProdeskelNumberParser;
use App\Services\Ingestion\GeographyResolver;
use App\Services\Ingestion\RowHashService;
use App\Services\Ingestion\MasterXlsReconciler;
use App\Services\Ingestion\ProdeskelFileIngestor;
use App\Services\Ingestion\Sinks\DryRunStagingSink;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class PhaseC1DataQualityTest extends TestCase
{
    /**
     * Test 1: Pos Kamling in kelembagaan_lembaga_keamanan is qualitative attribute (string),
     * not converted to integer, preserves exact "Ada" / "Tidak Ada".
     */
    public function test_pos_kamling_is_qualitative_attribute_and_flat_grain(): void
    {
        $reg = DatasetRegistry::where('dataset_key', 'kelembagaan_lembaga_keamanan')->firstOrFail();
        $this->assertEquals('flat', $reg->structure_type);
        $this->assertEquals('desa', $reg->grain);
        $this->assertEquals([], $reg->dimension_fields ?: []);
        $this->assertEquals(['desa_id', 'tanggal'], $reg->natural_key);

        $attrs = collect($reg->attribute_definitions)->keyBy('source_column_index');
        $this->assertTrue($attrs->has(9), "Col 9 must be in attribute_definitions");
        $col9 = $attrs->get(9);
        $this->assertEquals('pos_kamling_status', $col9['canonical_field']);
        $this->assertEquals('qualitative_attribute', $col9['role']);
        $this->assertEquals('string', $col9['data_type']);
        $this->assertEquals('none', $col9['aggregation']);

        // Check indicators do NOT include pos_kamling
        $inds = collect($reg->indicator_definitions)->pluck('canonical_field')->all();
        $this->assertNotContains('pos_kamling', $inds);
        $this->assertNotContains('pos_kamling_status', $inds);
    }

    /**
     * Test 2: Date Policy rejects future dates with REJECT_FUTURE_DATE and does not autocorrect.
     */
    public function test_date_parser_rejects_future_dates_strictly(): void
    {
        $tz = config('app.timezone', 'Asia/Jakarta');
        $today = Carbon::now($tz)->startOfDay();
        $dateParser = new ProdeskelDateParser(1990, $today->format('Y-m-d'), 0);

        // Past date: valid
        $resPast = $dateParser->parse('15/06/2020');
        $this->assertNull($resPast['error_code']);
        $this->assertEquals('2020-06-15', $resPast['parsed_date']);

        // Future date (e.g. 2028 or tomorrow): REJECT_FUTURE_DATE
        $tomorrow = $today->copy()->addDays(2)->format('d/m/Y');
        $resFuture = $dateParser->parse($tomorrow);
        $this->assertEquals('REJECT_FUTURE_DATE', $resFuture['error_code']);
        $this->assertEquals($today->copy()->addDays(2)->format('Y-m-d'), $resFuture['parsed_date']);

        $resFarFuture = $dateParser->parse('01/01/2030');
        $this->assertEquals('REJECT_FUTURE_DATE', $resFarFuture['error_code']);

        // Invalid format: INVALID_DATE
        $resInvalid = $dateParser->parse('not-a-date');
        $this->assertEquals('INVALID_DATE', $resInvalid['error_code']);
    }

    /**
     * Test 3: Natural key remediation: all 21 dimensional datasets extract dimensions correctly.
     */
    public function test_all_21_dimensional_datasets_extract_dimensions(): void
    {
        $dimRegistries = DatasetRegistry::where('structure_type', 'dimensional')->get();
        $this->assertCount(21, $dimRegistries, "Expected exactly 21 dimensional datasets");

        $csvBase = realpath(base_path('../datalampung/raw'));
        $ingestor = app(ProdeskelFileIngestor::class);

        foreach ($dimRegistries as $reg) {
            $sink = new DryRunStagingSink();
            $definitionHash = hash('sha256', json_encode($reg->toArray()));
            $summary = $ingestor->ingestFile($reg, $csvBase, $sink, $definitionHash);

            $this->assertEquals('COMPLETED', $summary['status']);
            $fileSummary = $sink->fileSummaries[$reg->dataset_key];
            $this->assertGreaterThan(0, $fileSummary['raw_rows']);

            // Verify configured dimensions match natural key
            $dims = $reg->dimension_fields ?: [];
            $this->assertNotEmpty($dims, "Dataset {$reg->dataset_key} must have configured dimensions");
            foreach ($dims as $dim) {
                $this->assertContains($dim, $reg->natural_key);
            }
        }
    }

    /**
     * Test 4: Existing Phase C ingestion run remains immutable in the isolated testing database.
     */
    public function test_existing_phase_c_run_remains_immutable(): void
    {
        $phaseCRunId = 'a1b5a34d-947e-49f9-9970-d3008f4b80e8';
        $run = DB::table('staging.ingestion_runs')->where('id', $phaseCRunId)->first();

        $this->assertNotNull($run, "Original Phase C run {$phaseCRunId} must exist in staging.ingestion_runs (pada database testing terisolasi)");
        $this->assertEquals(43, $run->source_file_count);
        $this->assertEquals(203572, $run->source_row_count);
        $this->assertEquals('completed', $run->status);

        // Assert file count in staging.ingestion_files for this run is 43
        $fileCount = DB::table('staging.ingestion_files')->where('ingestion_run_id', $phaseCRunId)->count();
        $this->assertEquals(43, $fileCount);
    }

    /**
     * Test 5: All rows in a true conflict group are quarantined (CONFLICT_REVIEW_REQUIRED).
     * Tests:
     *  - 2-row group: same natural key, payload A vs B -> BOTH rows quarantined
     *  - 3-row group: same natural key, A, A, B -> ALL 3 rows quarantined
     */
    public function test_all_rows_in_true_conflict_group_are_quarantined(): void
    {
        $reg = DatasetRegistry::where('dataset_key', 'kelembagaan_lembaga_ekonomi')->firstOrFail();
        $ingestor = app(ProdeskelFileIngestor::class);
        $definitionHash = hash('sha256', json_encode($reg->toArray()));

        $tempDir = storage_path('app/temp_test');
        if (!is_dir($tempDir)) {
            mkdir($tempDir, 0777, true);
        }

        // Case 1: 2-row group: same natural key, payload A vs payload B
        $testFile2 = $tempDir . '/test_conflict_2rows.csv';
        $rowA = '"LAMPUNG";"KOTA BANDAR LAMPUNG";"ENGGAL";"KELURAHAN";"1871171006";"PAHOMAN";"14/12/2012";"Koperasi Unit Desa";"1";"2";"10"' . "\n";
        $rowB = '"LAMPUNG";"KOTA BANDAR LAMPUNG";"ENGGAL";"KELURAHAN";"1871171006";"PAHOMAN";"14/12/2012";"Koperasi Unit Desa";"7";"7";"10"' . "\n";
        file_put_contents($testFile2, $rowA . $rowB);

        $sink2 = new DryRunStagingSink();
        $sink2->captureRows = true;

        $tempReg = clone $reg;
        $tempReg->source_path = 'temp_test/test_conflict_2rows.csv';
        $tempReg->source_hash = hash_file('sha256', $testFile2);

        // Ingest the 2-row conflict file
        $summary2 = $ingestor->ingestFile($tempReg, storage_path('app'), $sink2, $definitionHash);

        $this->assertEquals('COMPLETED', $summary2['status']);
        $this->assertCount(2, $sink2->capturedRows);

        // Assert BOTH rows are CONFLICT_REVIEW_REQUIRED
        $this->assertEquals('CONFLICT_REVIEW_REQUIRED', $sink2->capturedRows[0]['raw']['publication_status']);
        $this->assertEquals('CONFLICT_REVIEW_REQUIRED', $sink2->capturedRows[0]['parsed']['publication_status']);
        $this->assertEquals('CONFLICT_REVIEW_REQUIRED', $sink2->capturedRows[1]['raw']['publication_status']);
        $this->assertEquals('CONFLICT_REVIEW_REQUIRED', $sink2->capturedRows[1]['parsed']['publication_status']);

        $fileSummary2 = $sink2->fileSummaries[$reg->dataset_key];
        $this->assertEquals(1, $fileSummary2['true_conflict_groups']);
        $this->assertEquals(2, $fileSummary2['true_conflict_affected_rows']);
        $this->assertEquals(0, $fileSummary2['publication_counts']['PUBLISH_CANDIDATE']);
        $this->assertEquals(2, $fileSummary2['publication_counts']['CONFLICT_REVIEW_REQUIRED']);

        // Case 2: 3-row group: same natural key, A, A, B
        $testFile3 = $tempDir . '/test_conflict_3rows.csv';
        file_put_contents($testFile3, $rowA . $rowA . $rowB);

        $sink3 = new DryRunStagingSink();
        $sink3->captureRows = true;

        $tempReg3 = clone $reg;
        $tempReg3->source_path = 'temp_test/test_conflict_3rows.csv';
        $tempReg3->source_hash = hash_file('sha256', $testFile3);

        $summary3 = $ingestor->ingestFile($tempReg3, storage_path('app'), $sink3, $definitionHash);

        $this->assertEquals('COMPLETED', $summary3['status']);
        $this->assertCount(3, $sink3->capturedRows);

        // Assert ALL 3 rows are CONFLICT_REVIEW_REQUIRED
        for ($i = 0; $i < 3; $i++) {
            $this->assertEquals('CONFLICT_REVIEW_REQUIRED', $sink3->capturedRows[$i]['raw']['publication_status'], "Row {$i} raw must be CONFLICT_REVIEW_REQUIRED");
            $this->assertEquals('CONFLICT_REVIEW_REQUIRED', $sink3->capturedRows[$i]['parsed']['publication_status'], "Row {$i} parsed must be CONFLICT_REVIEW_REQUIRED");
        }

        $fileSummary3 = $sink3->fileSummaries[$reg->dataset_key];
        $this->assertEquals(1, $fileSummary3['true_conflict_groups']);
        $this->assertEquals(3, $fileSummary3['true_conflict_affected_rows']);
        $this->assertEquals(0, $fileSummary3['publication_counts']['PUBLISH_CANDIDATE']);
        $this->assertEquals(3, $fileSummary3['publication_counts']['CONFLICT_REVIEW_REQUIRED']);

        // Clean up test files
        @unlink($testFile2);
        @unlink($testFile3);
        @rmdir($tempDir);
    }
}
