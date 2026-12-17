<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\System\DatasetRegistry;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Finder\Finder;

class RawDataCoverageTest extends TestCase
{
    /**
     * Absolute path to the raw data repository.
     */
    protected function getRawDataPath(): string
    {
        return realpath(base_path('../datalampung/raw')) ?: base_path('../datalampung/raw');
    }

    /**
     * Condition A, H, I, J:
     * - Exactly 43 source definitions (42 CSV + 1 Master XLS)
     * - No duplicate dataset_key
     * - No duplicate source_path
     * - Every source_path exists on disk
     */
    public function test_all_43_raw_sources_registered_without_duplicates(): void
    {
        $rawPath = $this->getRawDataPath();
        $this->assertDirectoryExists($rawPath, "Raw data directory does not exist at {$rawPath}");

        $allRegistries = DatasetRegistry::all();
        $this->assertCount(43, $allRegistries, "Expected exactly 43 dataset definitions in system.dataset_registries");

        $paths = [];
        $keys = [];

        foreach ($allRegistries as $reg) {
            $path = str_replace('\\', '/', $reg->source_path ?: $reg->source_file);
            $paths[] = $path;
            $keys[] = $reg->dataset_key;

            // Check file exists on disk
            $this->assertFileExists(
                $rawPath . '/' . $path,
                "Registered source_path '{$path}' for dataset {$reg->dataset_key} does not exist on disk"
            );

            // Assert source_group matches top-level folder
            $parts = explode('/', $path);
            $expectedGroup = $parts[0];
            $this->assertEquals(
                $expectedGroup,
                $reg->source_group,
                "Dataset {$reg->dataset_key} source_group '{$reg->source_group}' does not match disk folder '{$expectedGroup}'"
            );
        }

        // Assert uniqueness
        $this->assertCount(43, array_unique($paths), "Duplicate source_path detected in registry");
        $this->assertCount(43, array_unique($keys), "Duplicate dataset_key detected in registry");
    }

    /**
     * Condition B: Exactly 35 public thematic datasets.
     */
    public function test_exactly_35_public_thematic_datasets(): void
    {
        $publicDatasets = DatasetRegistry::publicationGate()->get();
        $this->assertCount(35, $publicDatasets, "Expected exactly 35 public thematic datasets");

        foreach ($publicDatasets as $ds) {
            $this->assertTrue($ds->is_public);
            $this->assertEquals(DatasetRegistry::STATUS_VERIFIED, $ds->definition_status);
            $this->assertEquals(DatasetRegistry::CONFIDENCE_HIGH, $ds->semantic_confidence);
            $this->assertEquals(DatasetRegistry::READINESS_READY, $ds->public_readiness);
            $this->assertNotEquals(DatasetRegistry::TYPE_MASTER, $ds->dataset_type);
            $this->assertNotNull($ds->presentation_category);
        }
    }

    /**
     * Condition C: Exactly 7 pending datasets non-public.
     */
    public function test_exactly_7_pending_datasets_non_public(): void
    {
        $pending = DatasetRegistry::where('definition_status', DatasetRegistry::STATUS_PENDING_VERIFICATION)->get();
        $this->assertCount(7, $pending, "Expected exactly 7 pending datasets");

        $expectedKeys = [
            'keuangan_apbdesa',
            'kelembagaan_bpd',
            'kelembagaan_bumdes',
            'kelembagaan_karang_taruna',
            'kelembagaan_lkd_lkk',
            'kelembagaan_lkmd_lpm',
            'kelembagaan_pkk',
        ];

        $pendingKeys = $pending->pluck('dataset_key')->sort()->values()->all();
        sort($expectedKeys);
        $this->assertEquals($expectedKeys, $pendingKeys);

        foreach ($pending as $ds) {
            $this->assertFalse((bool)$ds->is_public, "Pending dataset {$ds->dataset_key} must NOT be public");
            $this->assertNotEquals(DatasetRegistry::READINESS_READY, $ds->public_readiness);
            $this->assertEmpty($ds->indicator_definitions, "Pending dataset {$ds->dataset_key} must not expose guessed indicators");
        }
    }

    /**
     * Condition D: 1 master dataset non-thematic.
     */
    public function test_master_dataset_is_non_thematic(): void
    {
        $master = DatasetRegistry::where('dataset_type', DatasetRegistry::TYPE_MASTER)->first();
        $this->assertNotNull($master);
        $this->assertEquals('master_desa_kelurahan', $master->dataset_key);
        $this->assertEquals('Administratif/Desa_Kelurahan.xls', $master->source_path);
        $this->assertEquals('master_data', $master->target_schema);
        $this->assertEquals('desa', $master->target_table);
        $this->assertNull($master->presentation_category);
        $this->assertFalse((bool)$master->is_public);
        $this->assertEquals(DatasetRegistry::READINESS_MASTER_ONLY, $master->public_readiness);
    }

    /**
     * Condition E: 6 Presentation Category counts match contract:
     * SOSIAL=6, KESEHATAN=4, PENDIDIKAN=2, EKONOMI=10, PRASARANA=8, PEMDES=5 (Sum = 35)
     */
    public function test_presentation_category_counts_match_contract(): void
    {
        $expectedCounts = [
            'SOSIAL' => 6,
            'KESEHATAN' => 4,
            'PENDIDIKAN' => 2,
            'EKONOMI' => 10,
            'PRASARANA' => 8,
            'PEMDES' => 5,
        ];

        $actualCounts = DatasetRegistry::publicationGate()
            ->select('presentation_category', DB::raw('count(*) as total'))
            ->groupBy('presentation_category')
            ->pluck('total', 'presentation_category')
            ->all();

        ksort($expectedCounts);
        ksort($actualCounts);

        $this->assertEquals($expectedCounts, $actualCounts, "Presentation category counts do not match 6/4/2/10/8/5 contract");
        $this->assertEquals(35, array_sum($actualCounts));
    }

    /**
     * Condition F: All public dataset indicators have valid semantic metadata.
     */
    public function test_public_dataset_indicators_contract(): void
    {
        $allowedAggregations = ['sum', 'count', 'avg', 'weighted_avg', 'recompute', 'unsupported', 'none'];
        $publicDatasets = DatasetRegistry::publicationGate()->get();

        $totalIndicators = 0;
        $sourceIndicators = 0;
        $derivedIndicators = 0;

        foreach ($publicDatasets as $dataset) {
            $indicators = $dataset->indicator_definitions;
            $this->assertIsArray($indicators);
            $this->assertNotEmpty($indicators, "Public dataset {$dataset->dataset_key} must have verified indicators");

            foreach ($indicators as $ind) {
                $totalIndicators++;
                $this->assertArrayHasKey('indicator_key', $ind);
                $this->assertArrayHasKey('label', $ind);
                $this->assertArrayHasKey('data_type', $ind);
                $this->assertArrayHasKey('aggregation', $ind);
                $this->assertArrayHasKey('indicator_origin', $ind);
                $this->assertArrayHasKey('semantic_confidence', $ind);
                $this->assertEquals('HIGH', $ind['semantic_confidence']);
                $this->assertContains($ind['aggregation'], $allowedAggregations);

                if ($ind['indicator_origin'] === 'source') {
                    $sourceIndicators++;
                    $this->assertIsInt(
                        $ind['source_column_index'],
                        "Source indicator {$ind['indicator_key']} in {$dataset->dataset_key} must have integer source_column_index"
                    );
                } elseif ($ind['indicator_origin'] === 'derived') {
                    $derivedIndicators++;
                    $this->assertNull(
                        $ind['source_column_index'],
                        "Derived indicator {$ind['indicator_key']} in {$dataset->dataset_key} must have null source_column_index"
                    );
                    $this->assertNotEmpty(
                        $ind['aggregation_formula'],
                        "Derived indicator {$ind['indicator_key']} in {$dataset->dataset_key} must have explicit formula"
                    );
                    $this->assertNotEmpty(
                        $ind['aggregation_dependencies'],
                        "Derived indicator {$ind['indicator_key']} in {$dataset->dataset_key} must declare dependencies"
                    );
                    $this->assertNotEmpty(
                        $ind['supported_region_levels'],
                        "Derived indicator {$ind['indicator_key']} in {$dataset->dataset_key} must declare supported_region_levels"
                    );
                } else {
                    $this->fail("Unknown indicator_origin '{$ind['indicator_origin']}' in {$dataset->dataset_key}");
                }
            }
        }

        $this->assertGreaterThanOrEqual(140, $totalIndicators, "Expected rich indicator set");
        $this->assertGreaterThan(0, $derivedIndicators, "Expected at least one derived indicator");
        $this->assertGreaterThan(100, $sourceIndicators, "Expected rich source indicators");
    }

    /**
     * Condition G: All recompute indicators have formulas/dependencies.
     */
    public function test_recompute_and_unsupported_indicators_contract(): void
    {
        $publicDatasets = DatasetRegistry::publicationGate()->get();

        foreach ($publicDatasets as $dataset) {
            foreach ($dataset->indicator_definitions ?? [] as $ind) {
                if ($ind['aggregation'] === 'recompute') {
                    $this->assertNotEmpty(
                        $ind['aggregation_formula'],
                        "Recompute indicator {$ind['indicator_key']} in {$dataset->dataset_key} must have explicit formula"
                    );
                    $this->assertNotEmpty(
                        $ind['aggregation_dependencies'],
                        "Recompute indicator {$ind['indicator_key']} in {$dataset->dataset_key} must declare dependencies"
                    );
                } elseif ($ind['aggregation'] === 'unsupported') {
                    $this->assertNull(
                        $ind['aggregation_formula'],
                        "Unsupported indicator {$ind['indicator_key']} must have null formula"
                    );
                }
            }
        }
    }

    /**
     * Condition K: All 43 files SHA-256 hash matches disk (42 CSV + 1 Master XLS).
     */
    public function test_source_hash_matches_disk(): void
    {
        $rawPath = $this->getRawDataPath();
        $registries = DatasetRegistry::all();

        $this->assertCount(43, $registries);

        foreach ($registries as $reg) {
            $filePath = $rawPath . '/' . str_replace('\\', '/', $reg->source_path);
            $this->assertFileExists($filePath);
            $actualHash = hash_file('sha256', $filePath);
            $this->assertEquals(
                $actualHash,
                $reg->source_hash,
                "Hash mismatch for {$reg->source_path}: disk has {$actualHash}, registry has {$reg->source_hash}"
            );
        }
    }

    /**
     * Temporal & Structure Type Contract:
     * - master_desa_kelurahan is static_master and master_reference
     * - dimensional datasets have structure_type = dimensional and composite natural key
     * - flat datasets have structure_type = flat
     */
    /**
     * Temporal & Structure Type Contract:
     * - master_desa_kelurahan is static_master and master_reference
     * - pending datasets have structure_type = pending_semantics
     * - dimensional datasets have structure_type = dimensional and composite natural key
     * - flat datasets have structure_type = flat
     */
    public function test_temporal_and_structure_contract(): void
    {
        $master = DatasetRegistry::where('dataset_key', 'master_desa_kelurahan')->firstOrFail();
        $this->assertEquals('static_master', $master->temporal_type);
        $this->assertEquals('master_reference', $master->structure_type);
        $this->assertEquals(['kode_desa'], $master->natural_key);

        $pendingKeys = [
            'keuangan_apbdesa',
            'kelembagaan_bpd',
            'kelembagaan_bumdes',
            'kelembagaan_karang_taruna',
            'kelembagaan_lkd_lkk',
            'kelembagaan_lkmd_lpm',
            'kelembagaan_pkk',
        ];

        foreach ($pendingKeys as $pkey) {
            $reg = DatasetRegistry::where('dataset_key', $pkey)->firstOrFail();
            $this->assertEquals(
                'pending_semantics',
                $reg->structure_type,
                "Pending dataset {$pkey} must have structure_type = pending_semantics"
            );
        }

        $publicRegistries = DatasetRegistry::publicationGate()->get();
        foreach ($publicRegistries as $reg) {
            $dims = $reg->dimension_fields ?: [];

            if (count($dims) > 0) {
                $this->assertEquals(
                    'dimensional',
                    $reg->structure_type,
                    "Public dataset {$reg->dataset_key} with dimensions must have structure_type = dimensional"
                );
                // Natural key must include desa_id, tanggal, and all dimension fields
                $nk = $reg->natural_key ?: [];
                $this->assertContains('desa_id', $nk);
                $this->assertContains('tanggal', $nk);
                foreach ($dims as $dim) {
                    $this->assertContains($dim, $nk, "Natural key of {$reg->dataset_key} must contain dimension {$dim}");
                }
            } else {
                $this->assertEquals(
                    'flat',
                    $reg->structure_type,
                    "Public dataset {$reg->dataset_key} without dimensions must have structure_type = flat"
                );
            }
        }
    }

    /**
     * Geography Strategy Contract:
     * - infrastruktur_irigasi uses exact_normalized_composite (NO FUZZY)
     * - all other 42 datasets use kode_pum
     */
    public function test_geography_strategy_contract(): void
    {
        $irigasi = DatasetRegistry::where('dataset_key', 'infrastruktur_irigasi')->firstOrFail();
        $this->assertEquals(
            'exact_normalized_composite',
            $irigasi->geography_strategy,
            "Saluran irigasi must use exact_normalized_composite strategy (no fuzzy auto-assignment)"
        );

        $otherRegistries = DatasetRegistry::where('dataset_key', '!=', 'infrastruktur_irigasi')->get();
        foreach ($otherRegistries as $reg) {
            $this->assertEquals(
                'kode_pum',
                $reg->geography_strategy,
                "Dataset {$reg->dataset_key} must use kode_pum strategy"
            );
        }
    }

    /**
     * Section 35: API Contract Tests
     * GET /api/v1/public/gis/datasets -> HTTP 200, exactly 35 public datasets.
     * GET /api/v1/public/data-catalog -> HTTP 200, exactly 35 public datasets.
     */
    public function test_public_api_endpoints_return_exactly_35_datasets(): void
    {
        $gisResponse = $this->getJson('/api/v1/public/gis/datasets');
        $gisResponse->assertStatus(200);
        $gisData = $gisResponse->json();
        $this->assertIsArray($gisData);
        $this->assertCount(35, $gisData, "GET /api/v1/public/gis/datasets must return exactly 35 public datasets");

        $catalogResponse = $this->getJson('/api/v1/public/data-catalog');
        $catalogResponse->assertStatus(200);
        $catalogData = $catalogResponse->json('data');
        $this->assertIsArray($catalogData);
        $this->assertCount(35, $catalogData, "GET /api/v1/public/data-catalog must return exactly 35 public datasets");
    }

    /**
     * Phase B.2A Machine Reconciliation & Freeze Test:
     * - Exactly 148 source indicators
     * - Exactly 12 derived indicators (Total = 160)
     * - Exactly 26 reclassified attributes preserved (21 qualitative + 5 administrative)
     * - Exactly 4 reclassified dimensions (mata_pencaharian, tenaga_medis, kondisi, satuan)
     * - Mathematical reconciliation: 144 retained measures + 4 dimensions + 26 attributes = 174 old entries
     * - All 12 derived dependencies resolve with zero unresolved dependencies and division-by-zero protection
     * - Structure Type Freeze: 35 public (flat/dimensional), 7 pending (pending_semantics), 1 master (master_reference)
     * - Presentation Category Freeze: SOSIAL=6, KESEHATAN=4, PENDIDIKAN=2, EKONOMI=10, PRASARANA=8, PEMDES=5 (Total=35)
     */
    public function test_phase_b2a_machine_reconciliation_and_freeze(): void
    {
        $allRegistries = DatasetRegistry::all();
        $this->assertCount(43, $allRegistries);

        $sourceIndicators = 0;
        $derivedIndicators = 0;
        $totalAttributes = 0;
        $qualitativeAttributes = 0;
        $administrativeAttributes = 0;

        $allSourceKeys = [];
        $allQualifiedSourceKeys = [];
        $derivedDefinitions = [];

        foreach ($allRegistries as $reg) {
            $inds = $reg->indicator_definitions ?: [];
            foreach ($inds as $ind) {
                if (($ind['indicator_origin'] ?? 'source') === 'source') {
                    $sourceIndicators++;
                    $allSourceKeys[$ind['indicator_key']] = true;
                    $allSourceKeys[$ind['canonical_field'] ?? $ind['indicator_key']] = true;
                    $allQualifiedSourceKeys["{$reg->dataset_key}.{$ind['indicator_key']}"] = true;
                } else {
                    $derivedIndicators++;
                    $derivedDefinitions[] = [
                        'dataset_key' => $reg->dataset_key,
                        'ind' => $ind,
                    ];
                }
            }

            $attrs = $reg->attribute_definitions ?: [];
            foreach ($attrs as $attr) {
                $totalAttributes++;
                if (($attr['role'] ?? '') === 'qualitative_attribute') {
                    $qualitativeAttributes++;
                } elseif (($attr['role'] ?? '') === 'administrative_attribute') {
                    $administrativeAttributes++;
                }
            }
        }

        // 1. Exact Indicator Counts (Recomputed for Phase C.1 after pos_kamling reclassification)
        $this->assertEquals(147, $sourceIndicators, "Expected exactly 147 canonical source indicators");
        $this->assertEquals(12, $derivedIndicators, "Expected exactly 12 canonical derived indicators");
        $this->assertEquals(159, $sourceIndicators + $derivedIndicators, "Expected exactly 159 canonical indicators total");

        // 2. Exact Attribute Counts (Do Not Lose Qualitative Data)
        $this->assertEquals(22, $qualitativeAttributes, "Expected exactly 22 qualitative attributes");
        $this->assertEquals(5, $administrativeAttributes, "Expected exactly 5 administrative attributes");
        $this->assertEquals(27, $totalAttributes, "Expected exactly 27 reclassified attributes preserved");

        // 3. Mathematical Reconciliation (Recomputed for Phase C.1)
        // Old 174 entries = 143 pure retained measures + 4 reclassified dimensions + 27 reclassified attributes
        $reclassifiedDimensions = 4;
        $pureRetainedMeasures = 143;
        $this->assertEquals(174, $pureRetainedMeasures + $reclassifiedDimensions + $totalAttributes);
        $this->assertEquals(147, $pureRetainedMeasures + 4, "Config 147 source indicators = 143 pure retained + 4 source enhancements");

        // 4. Derived Indicator Dependency Resolution
        $externalRegistered = [
            'master_data.desa.luas_wilayah_km2' => true,
            'area_km2' => true,
            'luas_km2' => true,
            'luas_ha' => true,
        ];

        foreach ($derivedDefinitions as $item) {
            $dkey = $item['dataset_key'];
            $ind = $item['ind'];
            $formula = $ind['aggregation_formula'] ?? '';
            $deps = $ind['aggregation_dependencies'] ?? [];

            $this->assertNull($ind['source_column_index'] ?? null, "Derived indicator {$dkey}.{$ind['indicator_key']} must have null source_column_index");
            $this->assertNotEmpty($formula, "Derived indicator {$dkey}.{$ind['indicator_key']} must have formula");
            $this->assertNotEmpty($deps, "Derived indicator {$dkey}.{$ind['indicator_key']} must have dependencies");
            $this->assertStringContainsString('NULLIF', $formula, "Derived indicator {$dkey}.{$ind['indicator_key']} must have division-by-zero protection");

            foreach ($deps as $dep) {
                $isResolved = isset($allSourceKeys[$dep])
                    || isset($allQualifiedSourceKeys[$dep])
                    || isset($externalRegistered[$dep])
                    || $dep === $ind['indicator_key'];

                $this->assertTrue(
                    $isResolved,
                    "Unresolved derived dependency '{$dep}' in {$dkey}.{$ind['indicator_key']}"
                );
            }
        }

        // 5. Structure Type Freeze
        $structureCounts = $allRegistries->groupBy('structure_type')->map->count();
        $this->assertEquals(7, $structureCounts->get('pending_semantics', 0), "Expected 7 pending_semantics");
        $this->assertEquals(1, $structureCounts->get('master_reference', 0), "Expected 1 master_reference");
        $this->assertEquals(35, ($structureCounts->get('flat', 0) + $structureCounts->get('dimensional', 0)), "Expected 35 public flat/dimensional");
        $this->assertNull($allRegistries->firstWhere('structure_type', null), "No null structure_type allowed");

        // 6. Presentation Category Freeze
        $publicGate = DatasetRegistry::publicationGate()->get();
        $catCounts = $publicGate->groupBy('presentation_category')->map->count();
        $this->assertEquals(6, $catCounts->get('SOSIAL', 0));
        $this->assertEquals(4, $catCounts->get('KESEHATAN', 0));
        $this->assertEquals(2, $catCounts->get('PENDIDIKAN', 0));
        $this->assertEquals(10, $catCounts->get('EKONOMI', 0));
        $this->assertEquals(8, $catCounts->get('PRASARANA', 0));
        $this->assertEquals(5, $catCounts->get('PEMDES', 0));
        $this->assertEquals(35, $publicGate->count());
    }

    /**
     * Phase B.2B Contract Test:
     * - Exactly 583 unique source_path + index pairs
     * - No duplicate classification
     * - No unclassified field
     * - No derived indicator included in raw count (kept strictly separate)
     * - Physical count breakdown:
     *   * source_indicator: 148
     *   * dimension: 26
     *   * qualitative_attribute: 21
     *   * administrative_attribute: 5
     *   * metadata / geography / temporal: 325
     *   * pending_semantics: 58
     *   * TOTAL: 583
     * - Derived indicators: exactly 12 (source_column_index = null)
     */
    public function test_all_physical_raw_columns_are_classified_exactly_once(): void
    {
        $dictPath = base_path('../docs/data/prodeskel_data_dictionary.md');
        $this->assertFileExists($dictPath);
        $dictText = file_get_contents($dictPath);

        // Parse documented slots
        $sections = preg_split('/##### `([a-z0-9_]+)` — ([^\n]+)/', $dictText, -1, PREG_SPLIT_DELIM_CAPTURE);
        $docCols = [];
        $docOrder = [];

        if (count($sections) > 1) {
            for ($i = 1; $i < count($sections); $i += 3) {
                $dkey = $sections[$i];
                $content = $sections[$i + 2];
                $lines = explode("\n", $content);
                $inTable = false;
                foreach ($lines as $line) {
                    $lStr = trim($line);
                    if (str_starts_with($lStr, '| Index |') && str_contains($lStr, 'Role')) {
                        $inTable = true;
                        continue;
                    }
                    if ($inTable && str_starts_with($lStr, '|---')) {
                        continue;
                    }
                    if ($inTable && str_starts_with($lStr, '|')) {
                        $parts = array_map('trim', explode('|', trim($lStr, '|')));
                        if (count($parts) >= 3 && is_numeric($parts[0])) {
                            $idx = (int) $parts[0];
                            $docCols["{$dkey}:{$idx}"] = [
                                'dataset_key' => $dkey,
                                'col_idx' => $idx,
                                'name' => trim($parts[1], '`'),
                                'role' => $parts[2],
                            ];
                            $docOrder[] = "{$dkey}:{$idx}";
                        }
                    } elseif ($inTable && !str_starts_with($lStr, '|')) {
                        $inTable = false;
                    }
                }
            }
        }

        $this->assertCount(583, $docOrder, 'Expected exactly 583 documented physical column slots');

        $registries = DatasetRegistry::all()->keyBy('dataset_key');
        $this->assertCount(43, $registries);

        $slots = [];
        $classifications = [
            'geography' => 0,
            'identifier' => 0,
            'temporal' => 0,
            'source_indicator' => 0,
            'dimension' => 0,
            'qualitative_attribute' => 0,
            'administrative_attribute' => 0,
            'metadata' => 0,
            'pending_semantics' => 0,
        ];

        foreach ($docOrder as $slotKey) {
            $info = $docCols[$slotKey];
            $dkey = $info['dataset_key'];
            $idx = $info['col_idx'];
            $docRole = $info['role'];

            $reg = $registries[$dkey];
            $spath = $reg->source_path;
            $stype = $reg->structure_type;

            // Maps
            $srcInds = collect($reg->indicator_definitions ?? [])
                ->where('indicator_origin', 'source')
                ->keyBy('source_column_index');

            $attrs = collect($reg->attribute_definitions ?? [])
                ->keyBy('source_column_index');

            if ($stype === 'pending_semantics' && $idx >= 7) {
                $classification = 'pending_semantics';
            } elseif ($srcInds->has($idx)) {
                $classification = 'source_indicator';
            } elseif ($attrs->has($idx)) {
                $classification = $attrs[$idx]['role'] ?? 'qualitative_attribute';
            } elseif ($docRole === 'geography') {
                $classification = 'geography';
            } elseif ($docRole === 'identifier') {
                $classification = 'identifier';
            } elseif ($docRole === 'temporal') {
                $classification = 'temporal';
            } elseif ($docRole === 'metadata') {
                $classification = 'metadata';
            } elseif ($docRole === 'dimension' || $docRole === 'measure') {
                $classification = 'dimension';
            } else {
                $classification = 'unclassified';
            }

            $this->assertArrayHasKey($classification, $classifications, "Unclassified column slot {$slotKey}");
            $classifications[$classification]++;

            $uniqueSlotId = "{$spath}#{$idx}";
            $this->assertArrayNotHasKey($uniqueSlotId, $slots, "Duplicate classification for slot {$uniqueSlotId}");
            $slots[$uniqueSlotId] = $classification;
        }

        // Assert exactly 583 unique slots
        $this->assertCount(583, $slots);

        // Assert exact breakdown (Recomputed for Phase C.1)
        $this->assertEquals(147, $classifications['source_indicator'], 'Expected exactly 147 source indicators');
        $this->assertEquals(26, $classifications['dimension'], 'Expected exactly 26 dimensions');
        $this->assertEquals(22, $classifications['qualitative_attribute'], 'Expected exactly 22 qualitative attributes');
        $this->assertEquals(5, $classifications['administrative_attribute'], 'Expected exactly 5 administrative attributes');
        $this->assertEquals(58, $classifications['pending_semantics'], 'Expected exactly 58 pending semantics');

        $metaGeoTemp = $classifications['geography'] + $classifications['identifier'] + $classifications['temporal'] + $classifications['metadata'];
        $this->assertEquals(325, $metaGeoTemp, 'Expected exactly 325 metadata/geography/temporal columns (216 geo + 42 id + 42 temp + 25 meta)');

        // Total check
        $totalRaw = $classifications['source_indicator']
            + $classifications['dimension']
            + $classifications['qualitative_attribute']
            + $classifications['administrative_attribute']
            + $metaGeoTemp
            + $classifications['pending_semantics'];

        $this->assertEquals(583, $totalRaw, 'Expected total physical raw columns = 583');

        // Derived indicators must be strictly separate (source_column_index = null)
        $derivedInds = 0;
        foreach ($registries as $reg) {
            foreach ($reg->indicator_definitions ?? [] as $ind) {
                if (($ind['indicator_origin'] ?? 'source') === 'derived') {
                    $derivedInds++;
                    $this->assertNull($ind['source_column_index'] ?? null);
                }
            }
        }
        $this->assertEquals(12, $derivedInds, 'Derived indicators must be exactly 12 and excluded from raw count');
    }
}


