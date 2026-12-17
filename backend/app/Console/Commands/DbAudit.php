<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class DbAudit extends Command
{
    protected $signature = 'db:audit {--stats : Display detailed statistical summary of operational records} {--prodeskel : Inspect prodeskel legacy tables} {--indexes : Inspect database indexes in operasional schema} {--deep : Run comprehensive live database audit (A through I)} {--registries : Inspect dataset registries} {--desa-check : Inspect master_data.desa format} {--constraints : Inspect all FK and unique constraints} {--raw-inventory : Inventory and validate all files in datalampung/raw}';

    protected $description = 'Audit database schemas, operational tables, row counts, and timestamps';

    public function handle(): int
    {
        $this->info("=== BENTANG LAMPUNG DATABASE AUDIT ===");
        $this->info("Connection: " . config('database.default') . " | Host: " . config('database.connections.pgsql.host') . ":" . config('database.connections.pgsql.port') . " | Database: " . config('database.connections.pgsql.database'));

        $allSchemas = DB::select("SELECT schema_name FROM information_schema.schemata WHERE schema_name NOT LIKE 'pg_%' AND schema_name != 'information_schema' ORDER BY schema_name");
        $this->info("Available Schemas: " . implode(', ', array_map(fn($s) => $s->schema_name, $allSchemas)));

        $tables = DB::select("SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema IN ('master_data', 'operasional', 'system') ORDER BY table_schema, table_name");

        $operasionalTables = array_filter($tables, fn($t) => $t->table_schema === 'operasional');

        $rows = [];
        $totalRecords = 0;
        foreach ($operasionalTables as $t) {
            $fullName = "{$t->table_schema}.{$t->table_name}";
            $count = DB::table($fullName)->count();
            $totalRecords += $count;

            $cols = Schema::getColumnListing($fullName);
            $timeCols = array_intersect($cols, ['created_at', 'updated_at', 'tanggal_update']);

            $yearInfo = '-';
            if (in_array('tahun', $cols)) {
                $years = DB::table($fullName)->distinct()->pluck('tahun')->filter()->sort()->values()->toArray();
                $yearInfo = !empty($years) ? implode(', ', $years) : 'none';
            }

            $rows[] = [
                $t->table_name,
                number_format($count),
                implode(', ', $timeCols) ?: 'none',
                $yearInfo
            ];
        }

        $this->table(['Table (operasional)', 'Rows', 'Timestamp Columns', 'Tahun'], $rows);
        $this->info("Total Operational Tables: " . count($operasionalTables) . " | Total Records: " . number_format($totalRecords));

        if ($this->option('stats')) {
            $this->newLine();
            $this->info("--- DETAILED STATISTICAL SUMMARY ---");

            if (Schema::hasTable('operasional.etl_staging_raw')) {
                $stagingCount = DB::table('operasional.etl_staging_raw')->count();
                $this->line("ETL Staging Raw Records: " . number_format($stagingCount));
            }

            if (Schema::hasTable('master_data.desa')) {
                $desaCount = DB::table('master_data.desa')->count();
                $this->line("Master Data Desa: " . number_format($desaCount));
            }

            if (Schema::hasTable('system.dataset_registries')) {
                $regCount = DB::table('system.dataset_registries')->count();
                $this->line("System Dataset Registries: " . number_format($regCount));
            }
        }

        if ($this->option('prodeskel')) {
            $this->newLine();
            $this->info("--- PRODESKEL TABLES AUDIT ---");
            $prodeskelTables = DB::select("SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'prodeskel_%' ORDER BY tablename");
            if (empty($prodeskelTables)) {
                $this->line("No legacy prodeskel tables found in public schema.");
            } else {
                $pRows = [];
                foreach ($prodeskelTables as $pt) {
                    $pCount = DB::table($pt->tablename)->count();
                    $pRows[] = [$pt->tablename, number_format($pCount)];
                }
                $this->table(['Prodeskel Table', 'Rows'], $pRows);
            }
        }

        if ($this->option('indexes')) {
            $this->newLine();
            $this->info("--- OPERASIONAL SCHEMA INDEXES ---");
            $indexes = DB::select("SELECT tablename, indexname FROM pg_indexes WHERE schemaname = 'operasional' ORDER BY tablename, indexname");
            $idxRows = [];
            foreach ($indexes as $idx) {
                $idxRows[] = [$idx->tablename, $idx->indexname];
            }
            $this->table(['Table', 'Index Name'], $idxRows);
        }

        if ($this->option('registries')) {
            $this->newLine();
            $this->info("--- DATASET REGISTRIES INSPECTION ---");
            if (Schema::hasTable('dataset_registries')) {
                $registries = DB::table('dataset_registries')->orderBy('id')->get();
                $this->info("Total Registries Found: " . count($registries));
                $rRows = [];
                foreach ($registries as $r) {
                    $rRows[] = [
                        $r->id,
                        $r->file_name,
                        $r->table_name,
                        $r->category,
                        $r->type,
                        substr(json_encode($r->indicators ?? []), 0, 40)
                    ];
                }
                $this->table(['ID', 'File Name', 'Table Name', 'Category', 'Type', 'Indicators Preview'], $rRows);
            } else {
                $this->warn("dataset_registries table does not exist.");
            }
        }

        if ($this->option('desa-check')) {
            $this->newLine();
            $this->info("--- MASTER DATA DESA SAMPLE ---");
            $sample = DB::select("SELECT id, kode, nama, kecamatan_id FROM master_data.desa LIMIT 10");
            $dRows = array_map(fn($d) => [$d->id, $d->kode, $d->nama, $d->kecamatan_id], $sample);
            $this->table(['ID', 'Kode', 'Nama', 'Kecamatan ID'], $dRows);

            $this->info("Check for code 1810072006 or 18.10.07.2006 or 181007%:");
            $match = DB::select("SELECT id, kode, nama FROM master_data.desa WHERE kode = '1810072006' OR kode = '18.10.07.2006'");
            $mRows = array_map(fn($d) => [$d->id, $d->kode, $d->nama], $match);
            $this->table(['ID', 'Kode', 'Nama'], $mRows);

            $this->info("Check for Waringin Sari in master_data.desa:");
            $waringin = DB::select("SELECT d.id, d.kode, d.nama, k.nama as kec, b.nama as kab FROM master_data.desa d JOIN master_data.kecamatan k ON d.kecamatan_id = k.id JOIN master_data.kabupaten b ON k.kabupaten_id = b.id WHERE d.nama ILIKE '%WARINGIN%'");
            $wRows = array_map(fn($d) => [$d->id, $d->kode, $d->nama, $d->kec, $d->kab], $waringin);
            $this->table(['ID', 'Kode', 'Nama', 'Kecamatan', 'Kabupaten'], $wRows);
        }

        if ($this->option('constraints')) {
            $this->newLine();
            $this->info("--- FOREIGN KEYS IN SYSTEM & OPERASIONAL ---");
            $fks = DB::select("
                SELECT tc.table_schema, tc.table_name, kcu.column_name,
                       ccu.table_schema AS foreign_table_schema, ccu.table_name AS foreign_table_name, ccu.column_name AS foreign_column_name,
                       tc.constraint_name
                FROM information_schema.table_constraints AS tc
                JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
                JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
                WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema IN ('master_data', 'operasional', 'system')
                ORDER BY tc.table_schema, tc.table_name
            ");
            $fkRows = array_map(fn($f) => [
                "{$f->table_schema}.{$f->table_name}",
                $f->column_name,
                "{$f->foreign_table_schema}.{$f->foreign_table_name}({$f->foreign_column_name})",
                $f->constraint_name
            ], $fks);
            $this->table(['Table', 'Column', 'Foreign Target', 'Constraint Name'], $fkRows);

            $this->newLine();
            $this->info("--- UNIQUE CONSTRAINTS (OPERASIONAL & MASTER & SYSTEM) ---");
            $uniques = DB::select("
                SELECT tc.table_schema, tc.table_name, tc.constraint_name, string_agg(kcu.column_name, ', ' ORDER BY kcu.ordinal_position) as columns
                FROM information_schema.table_constraints tc
                JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
                WHERE tc.constraint_type = 'UNIQUE' AND tc.table_schema IN ('operasional', 'master_data', 'system')
                GROUP BY tc.table_schema, tc.table_name, tc.constraint_name
                ORDER BY tc.table_schema, tc.table_name
            ");
            $unqRows = array_map(fn($u) => ["{$u->table_schema}.{$u->table_name}", $u->constraint_name, $u->columns], $uniques);
            $this->table(['Table', 'Constraint Name', 'Columns'], $unqRows);
        }

        if ($this->option('raw-inventory')) {
            $this->newLine();
            $this->info("--- DATALAMPUNG/RAW FILE INVENTORY ---");
            $rawBase = base_path('../datalampung/raw');
            $files = [];
            $iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($rawBase));
            foreach ($iterator as $f) {
                if ($f->isFile()) {
                    $files[] = $f->getPathname();
                }
            }
            sort($files);
            $this->info("Total Files Found in datalampung/raw: " . count($files));

            $syncCmd = new \App\Console\Commands\SyncV2LocalRawData();
            $ref = new \ReflectionClass($syncCmd);
            $mappingProp = $ref->getProperty('mapping');
            $mappingProp->setAccessible(true);
            $v2Mapping = $mappingProp->getValue($syncCmd);

            $invRows = [];
            $csvCount = 0;
            $xlsCount = 0;

            foreach ($files as $filePath) {
                $relPath = str_replace($rawBase . DIRECTORY_SEPARATOR, '', $filePath);
                $relPath = str_replace('\\', '/', $relPath);
                $baseName = basename($filePath);
                $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
                $size = number_format(filesize($filePath)) . ' B';

                if ($ext === 'csv') {
                    $csvCount++;
                    $lines = 0;
                    $cols = 0;
                    $hasHeader = 'No';
                    $fp = fopen($filePath, 'r');
                    if ($fp) {
                        $firstRow = fgetcsv($fp, 10000, ';');
                        if ($firstRow) {
                            $cols = count($firstRow);
                            if (strtoupper($firstRow[0] ?? '') === 'PROVINSI' || strtoupper($firstRow[4] ?? '') === 'KODE PUM') {
                                $hasHeader = 'Yes';
                            }
                        }
                        while (fgets($fp) !== false) {
                            $lines++;
                        }
                        fclose($fp);
                    }
                    $isMapped = isset($v2Mapping[$baseName]) ? 'YES (' . $v2Mapping[$baseName] . ')' : 'MISSING (Unmapped)';
                    $invRows[] = [$relPath, $size, $lines + 1, $cols, $hasHeader, $isMapped];
                } elseif ($ext === 'xls' || $ext === 'xlsx') {
                    $xlsCount++;
                    $invRows[] = [$relPath, $size, 'Excel binary', '-', '-', 'MASTER (Administratif)'];
                }
            }

            $this->table(['File Path (rel)', 'Size', 'Lines', 'Cols', 'Header?', 'SyncV2 Mapping'], $invRows);
            $this->info("CSV Files: {$csvCount} | XLS Files: {$xlsCount} | Total: " . count($files));
        }

        if ($this->option('deep')) {
            $this->runDeepAudit();
        }

        return 0;
    }

    private function runDeepAudit(): void
    {
        $this->newLine(2);
        $this->info("==========================================================");
        $this->info("            LIVE COMPREHENSIVE DATABASE AUDIT             ");
        $this->info("==========================================================");

        $this->newLine();
        $this->info("--- SECTION A & B: ALL TABLES & ROW COUNTS BY SCHEMA ---");
        $schemas = ['master_data', 'staging', 'operasional', 'system', 'public'];
        $allTables = DB::select("SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema IN ('" . implode("','", $schemas) . "') ORDER BY table_schema, table_name");

        $tableRows = [];
        foreach ($allTables as $t) {
            $fullName = "\"{$t->table_schema}\".\"{$t->table_name}\"";
            try {
                $count = DB::table(DB::raw($fullName))->count();
                $tableRows[] = [$t->table_schema, $t->table_name, number_format($count)];
            } catch (\Throwable $e) {
                $tableRows[] = [$t->table_schema, $t->table_name, 'ERR: ' . substr($e->getMessage(), 0, 30)];
            }
        }
        $this->table(['Schema', 'Table', 'Row Count'], $tableRows);

        $this->newLine();
        $this->info("--- SECTION A.5: DATASET REGISTRIES CONTENT ---");
        if (Schema::hasTable('dataset_registries')) {
            $registries = DB::table('dataset_registries')->get();
            $this->line("Total records in dataset_registries: " . count($registries));
            $regRows = [];
            foreach ($registries as $r) {
                $regRows[] = [
                    $r->id ?? '-',
                    $r->file_name ?? ($r->source_file ?? '-'),
                    $r->table_name ?? ($r->target_table ?? '-'),
                    $r->category ?? '-',
                    $r->type ?? '-'
                ];
            }
            $this->table(['ID', 'File Name', 'Table Name', 'Category', 'Type'], array_slice($regRows, 0, 45));
        } else {
            $this->warn("dataset_registries table does not exist!");
        }

        $this->newLine();
        $this->info("--- SECTION C.1: FOREIGN KEYS ---");
        $fks = DB::select("
            SELECT tc.table_schema, tc.table_name, kcu.column_name,
                   ccu.table_schema AS foreign_table_schema, ccu.table_name AS foreign_table_name, ccu.column_name AS foreign_column_name,
                   tc.constraint_name
            FROM information_schema.table_constraints AS tc
            JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
            JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema IN ('master_data', 'operasional', 'system')
            ORDER BY tc.table_schema, tc.table_name
        ");
        $fkRows = array_map(fn($f) => [
            "{$f->table_schema}.{$f->table_name}",
            $f->column_name,
            "{$f->foreign_table_schema}.{$f->foreign_table_name}({$f->foreign_column_name})",
            $f->constraint_name
        ], $fks);
        $this->table(['Table', 'Column', 'Foreign Target', 'Constraint Name'], $fkRows);

        $this->newLine();
        $this->info("--- SECTION C.2: UNIQUE CONSTRAINTS (OPERASIONAL & MASTER) ---");
        $uniques = DB::select("
            SELECT tc.table_schema, tc.table_name, tc.constraint_name, string_agg(kcu.column_name, ', ' ORDER BY kcu.ordinal_position) as columns
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
            WHERE tc.constraint_type = 'UNIQUE' AND tc.table_schema IN ('operasional', 'master_data')
            GROUP BY tc.table_schema, tc.table_name, tc.constraint_name
            ORDER BY tc.table_schema, tc.table_name
        ");
        $unqRows = array_map(fn($u) => ["{$u->table_schema}.{$u->table_name}", $u->constraint_name, $u->columns], $uniques);
        $this->table(['Table', 'Constraint Name', 'Columns'], $unqRows);

        $this->newLine();
        $this->info("--- SECTION D, E, F: PROVENANCE, RUN IDS, AND DATE RANGES ---");
        $operasionalTables = array_filter($allTables, fn($t) => $t->table_schema === 'operasional');
        $provRows = [];
        $suspiciousRows = [];
        $unmatchedDesaRows = [];

        $masterDesaIds = DB::table('master_data.desa')->pluck('id')->flip()->toArray();
        $masterDesaKodes = DB::table('master_data.desa')->pluck('kode')->map(fn($k) => preg_replace('/[^0-9]/', '', $k))->flip()->toArray();

        foreach ($operasionalTables as $t) {
            $fullName = "\"{$t->table_schema}\".\"{$t->table_name}\"";
            $cols = Schema::getColumnListing("{$t->table_schema}.{$t->table_name}");

            $count = DB::table(DB::raw($fullName))->count();
            if ($count === 0) continue;

            $hasSourceFile = in_array('source_file', $cols);
            $hasRunId = in_array('ingestion_run_id', $cols);
            $hasTanggal = in_array('tanggal', $cols);
            $hasTahun = in_array('tahun', $cols);

            $sourceFiles = $hasSourceFile ? DB::table(DB::raw($fullName))->distinct()->pluck('source_file')->filter()->toArray() : [];
            $runIds = $hasRunId ? DB::table(DB::raw($fullName))->distinct()->pluck('ingestion_run_id')->filter()->toArray() : [];

            $minDate = '-';
            $maxDate = '-';
            if ($hasTanggal) {
                $minDate = DB::table(DB::raw($fullName))->min('tanggal') ?? '-';
                $maxDate = DB::table(DB::raw($fullName))->max('tanggal') ?? '-';
            } elseif ($hasTahun) {
                $minDate = (string) (DB::table(DB::raw($fullName))->min('tahun') ?? '-');
                $maxDate = (string) (DB::table(DB::raw($fullName))->max('tahun') ?? '-');
            }

            $provRows[] = [
                $t->table_name,
                number_format($count),
                implode("\n", array_slice($sourceFiles, 0, 3)) . (count($sourceFiles) > 3 ? ' (+' . (count($sourceFiles)-3) . ')' : ''),
                count($runIds) > 0 ? implode(', ', array_slice($runIds, 0, 2)) : 'none',
                $minDate,
                $maxDate
            ];

            if ($hasSourceFile) {
                $suspicious = DB::table(DB::raw($fullName))
                    ->where(function($q) {
                        $q->where('source_file', 'ILIKE', '%manual_sample%')
                          ->orWhere('source_file', 'ILIKE', '%dummy%')
                          ->orWhere('source_file', 'ILIKE', '%sample%')
                          ->orWhere('source_file', 'ILIKE', '%mock%')
                          ->orWhere('source_file', 'ILIKE', '%random%')
                          ->orWhere('source_file', 'ILIKE', '%test%');
                    })
                    ->select('source_file', DB::raw('count(*) as c'))
                    ->groupBy('source_file')
                    ->get();

                foreach ($suspicious as $s) {
                    $suspiciousRows[] = [$t->table_name, $s->source_file, number_format($s->c)];
                }
            }

            if (in_array('desa_id', $cols)) {
                $distinctDesas = DB::table(DB::raw($fullName))->distinct()->pluck('desa_id')->toArray();
                $unmatched = 0;
                foreach ($distinctDesas as $dId) {
                    if (!$dId) {
                        $unmatched++;
                        continue;
                    }
                    $clean = preg_replace('/[^0-9]/', '', (string)$dId);
                    if (!isset($masterDesaIds[$dId]) && !isset($masterDesaKodes[$clean])) {
                        $unmatched++;
                    }
                }
                if ($unmatched > 0) {
                    $unmatchedDesaRows[] = [$t->table_name, count($distinctDesas), $unmatched];
                }
            }
        }
        $this->table(['Table', 'Rows', 'Source Files', 'Run IDs', 'Min Date', 'Max Date'], $provRows);

        $this->newLine();
        $this->info("--- SECTION I: SUSPICIOUS / SYNTHETIC PROVENANCE RECORDS ---");
        if (empty($suspiciousRows)) {
            $this->line("No suspicious provenance records found (none match 'manual_sample', 'dummy', 'sample', 'mock', 'random', 'test').");
        } else {
            $this->warn("FOUND SYNTHETIC / SUSPICIOUS PROVENANCE RECORDS:");
            $this->table(['Table', 'Source File Pattern', 'Row Count'], $suspiciousRows);
        }

        $this->newLine();
        $this->info("--- SECTION H: UNMATCHED DESA IDENTIFIERS ---");
        if (empty($unmatchedDesaRows)) {
            $this->line("All operational desa_ids cleanly match master_data.desa (100% matched).");
        } else {
            $this->warn("Unmatched desa_id detected:");
            $this->table(['Table', 'Distinct Desas', 'Unmatched Desas'], $unmatchedDesaRows);

            $sampleUnmatched = [];
            foreach ($operasionalTables as $t) {
                $cols = Schema::getColumnListing("{$t->table_schema}.{$t->table_name}");
                if (in_array('desa_id', $cols)) {
                    $distinct = DB::table("{$t->table_schema}.{$t->table_name}")->distinct()->pluck('desa_id')->toArray();
                    foreach ($distinct as $dId) {
                        if (!$dId) {
                            $sampleUnmatched[] = [$t->table_name, 'NULL', 'Null/Empty desa_id'];
                            break;
                        }
                        $clean = preg_replace('/[^0-9]/', '', (string)$dId);
                        if (!isset($masterDesaIds[$dId]) && !isset($masterDesaKodes[$clean])) {
                            $sampleUnmatched[] = [$t->table_name, (string)$dId, "Clean: '{$clean}' (not found in master)"];
                            if (count($sampleUnmatched) >= 15) break 2;
                        }
                    }
                }
            }
            if (!empty($sampleUnmatched)) {
                $this->info("Sample unmatched desa_id values:");
                $this->table(['Table', 'Raw desa_id in DB', 'Notes'], $sampleUnmatched);
            }
        }

        $this->newLine();
        $this->info("--- SECTION G: NATURAL KEY DUPLICATE CHECKS ---");
        $duplicateReports = [];
        foreach ($operasionalTables as $t) {
            $tableName = $t->table_name;
            $fullName = "\"{$t->table_schema}\".\"{$t->table_name}\"";
            $cols = Schema::getColumnListing("{$t->table_schema}.{$t->table_name}");

            $natKeys = ['desa_id'];
            if (in_array('tanggal', $cols)) $natKeys[] = 'tanggal';
            if (in_array('tahun', $cols)) $natKeys[] = 'tahun';

            foreach (['mata_pencaharian', 'kategori', 'jenis', 'komoditas', 'indikator', 'jenis_wisata', 'jenis_pemilu', 'obyek'] as $dim) {
                if (in_array($dim, $cols)) {
                    $natKeys[] = $dim;
                    break;
                }
            }

            if (count($natKeys) > 1 && DB::table(DB::raw($fullName))->count() > 0) {
                $keyStr = implode(', ', $natKeys);
                $dupCount = DB::table(DB::raw($fullName))
                    ->select(DB::raw("{$keyStr}, count(*) as c"))
                    ->groupBy($natKeys)
                    ->having(DB::raw('count(*)'), '>', 1)
                    ->count();

                if ($dupCount > 0) {
                    $duplicateReports[] = [$tableName, $keyStr, number_format($dupCount)];
                }
            }
        }

        if (empty($duplicateReports)) {
            $this->line("No duplicate natural keys found across active operational tables.");
        } else {
            $this->warn("Duplicate natural keys detected:");
            $this->table(['Table', 'Tested Natural Key', 'Duplicate Groups'], $duplicateReports);
        }
    }
}
