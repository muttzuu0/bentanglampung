<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SyncProdeskelRawData extends Command
{
    protected $signature = 'prodeskel:sync-raw';
    protected $description = 'Ingest all raw CSV files into prodeskel tables using the dataset registry mappings. Idempotent UPSERT without truncate.';

    public function handle()
    {
        $rawPath = base_path('../datalampung/raw');

        $registries = DB::table('dataset_registries')->get();
        if ($registries->isEmpty()) {
            $this->error("Dataset registry is empty! Please seed it first.");
            return 1;
        }

        $this->info("Starting Data Engine Ingestion...");

        $totalInserted = 0;
        $totalUpdated = 0;

        foreach ($registries as $registry) {
            $filePath = $this->findFileRecursive($rawPath, $registry->file_name)
                ?: $this->findFileRecursiveByStem($rawPath, $registry->file_name);

            if (!$filePath) {
                $this->warn("File not found: {$registry->file_name}");
                continue;
            }

            $this->info("Processing: {$registry->file_name} -> {$registry->table_name}");

            $headers = json_decode($registry->headers, true);
            $tableName = str_contains($registry->table_name, '.')
                ? $registry->table_name
                : 'operasional.' . $registry->table_name;
            $type = $registry->type;
            $eavField = $registry->eav_field;

            $records = $this->parseCsv($filePath);
            $batch = [];
            $batchSize = 1000;

            $columns = array_values(array_filter(
                \Illuminate\Support\Facades\Schema::getColumnListing($tableName),
                fn (string $column): bool => !in_array($column, ['id', 'created_at', 'updated_at', 'deleted_at', 'source_file', 'source_row_index', 'ingestion_run_id'], true)
            ));
            $colTypes = [];
            foreach ($columns as $column) {
                $colTypes[$column] = \Illuminate\Support\Facades\Schema::getColumnType($tableName, $column);
            }

            foreach ($records as $record) {
                if (count($record) < 7 || !isset($record[4], $record[6])) {
                    continue;
                }

                $rowData = [
                    'desa_id' => trim($record[4]),
                    'tanggal' => $this->parseDate(trim($record[6])),
                ];
                $dataColumns = array_values(array_diff($columns, ['desa_id', 'tanggal']));

                foreach ($dataColumns as $offset => $column) {
                    $value = trim($record[7 + $offset] ?? '');
                    if ($value === '' || $value === '?' || $value === '-') {
                        $value = in_array($colTypes[$column] ?? 'string', ['string', 'text'], true) ? 'Tidak tersedia' : 0;
                    }
                    $rowData[$column] = $this->castValue($value, $colTypes[$column] ?? 'string');
                }

                foreach ($dataColumns as $column) {
                    if (($rowData[$column] ?? null) === null) {
                        $rowData[$column] = in_array($colTypes[$column] ?? 'string', ['string', 'text'], true) ? 'Tidak tersedia' : 0;
                    }
                }

                $uniqueKeys = ['desa_id', 'tanggal'];
                $rowData['created_at'] = now();
                $rowData['updated_at'] = now();

                $batchKey = $rowData['desa_id'] . '|' . ($rowData['tanggal'] ?? '');
                $batch[$batchKey] = $rowData;

                if (count($batch) >= $batchSize) {
                    $this->upsertBatch($tableName, array_values($batch), $uniqueKeys);
                    $batch = [];
                }
            }

            if (count($batch) > 0) {
                $this->upsertBatch($tableName, array_values($batch), $uniqueKeys);
            }
        }

        $this->info("Ingestion completed successfully!");
        return 0;
    }

    private function upsertBatch($tableName, $batch, $uniqueKeys)
    {
        $updateColumns = array_values(array_diff(array_keys($batch[0]), ['created_at', ...$uniqueKeys]));

        DB::table($tableName)->upsert($batch, $uniqueKeys, $updateColumns);
    }

    private function parseDate(string $value): ?string
    {
        $parts = explode('/', $value);
        if (count($parts) !== 3) {
            return null;
        }

        [$day, $month, $year] = array_map('intval', $parts);
        return checkdate($month, $day, $year) ? sprintf('%04d-%02d-%02d', $year, $month, $day) : null;
    }

    private function castValue(string $value, string $type): int|float|string|null
    {
        $normalized = str_replace(',', '.', $value);
        $normalized = preg_replace('/[^0-9\.\-]/', '', $normalized);

        if (in_array($type, ['integer', 'smallint', 'bigint'], true)) {
            return is_numeric($normalized) ? (int) round((float) $normalized) : 0;
        }

        if (in_array($type, ['decimal', 'float', 'numeric'], true)) {
            return is_numeric($normalized) ? (float) $normalized : 0.0;
        }

        return $value;
    }

    private function findFileRecursive($dir, $fileName)
    {
        $iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir));
        foreach ($iterator as $file) {
            if ($file->getFilename() === $fileName) {
                return $file->getPathname();
            }
        }
        return null;
    }

    private function findFileRecursiveByStem(string $dir, string $fileName): ?string
    {
        $aliases = [
            'sosial_penduduk_kk' => 'penduduk_dan_kk',
            'sosial_mata_pencaharian' => 'mata_pencaharian',
            'sosial_tenaga_kerja' => 'tenaga_kerja',
            'sosial_adat_istiadat' => 'adat_istiadat',
            'sosial_partisipasi_politik' => 'partisipasi_politik',
            'kesehatan_tenaga_medis' => 'tenaga_medis',
            'kesehatan_sanitasi' => 'sanitasi',
            'kesehatan_sumber_air_pemanfaat' => 'sumber_air_bersih',
            'kesehatan_air_bersih_fasilitas' => 'air_bersih',
            'kesehatan_sampah' => 'sampah',
            'pendidikan_tingkat' => 'tingkat_pendidikan',
            'pendidikan_jenis_sekolah' => 'pendidikan',
            'ekonomi_tanaman_pangan' => 'tanaman_pangan',
            'ekonomi_perkebunan' => 'perkebunan',
            'ekonomi_buah_buahan' => 'buah_buahan',
            'ekonomi_peternakan' => 'peternakan',
            'ekonomi_perikanan' => 'hasil_tangkapan',
            'infrastruktur_transportasi' => 'transportasi',
            'infrastruktur_irigasi' => 'saluran_irigasi',
            'infrastruktur_energi' => 'sumber_energi',
            'infrastruktur_apbdesa' => 'apbdesa',
            'infrastruktur_kantor_desa' => 'kantor_desa_kelurahan',
            'infrastruktur_jenis_tanah' => 'jenis_lahan',
            'infrastruktur_kepemilikan_hutan' => 'kepemilikan_hutan',
            'pemdes_lembaga_pemerintahan' => 'lembaga_pemerintahan',
            'pemdes_lembaga_kemasyarakatan' => 'lembaga_kemasyarakatan',
            'pemdes_lembaga_ekonomi' => 'lembaga_ekonomi',
            'pemdes_lembaga_keamanan' => 'lembaga_keamanan',
            'pemdes_pendidikan_aparat' => 'pendidikan_aparat',
        ];
        $target = $aliases[$this->normalizeFileStem($fileName)] ?? $this->normalizeFileStem($fileName);
        $iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir));

        foreach ($iterator as $file) {
            if ($file->isFile() && $this->normalizeFileStem($file->getFilename()) === $target) {
                return $file->getPathname();
            }
        }

        return null;
    }

    private function normalizeFileStem(string $fileName): string
    {
        $stem = pathinfo($fileName, PATHINFO_FILENAME);
        $stem = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $stem) ?: $stem;

        return trim((string) preg_replace('/[^a-z0-9]+/', '_', strtolower($stem)), '_');
    }

    private function parseCsv($path)
    {
        $rows = [];
        if (($handle = fopen($path, "r")) !== FALSE) {
            while (($data = fgetcsv($handle, 10000, ";")) !== FALSE) {

                if (count($data) == 1 && str_contains($data[0], '|')) {
                    $data = explode('|', $data[0]);
                }

                if (count($data) == 1 && str_contains($data[0], "\t")) {
                    $data = explode("\t", $data[0]);
                }
                $rows[] = $data;
            }
            fclose($handle);
        }
        return $rows;
    }
}
