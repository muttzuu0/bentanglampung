<?php

namespace App\Services\Ingestion;

class RowHashService
{

    public function computeRawContentHash(string $datasetKey, array $rawValues): string
    {
        $payload = [
            'dataset_key' => $datasetKey,
            'raw_values' => $rawValues,
        ];

        return hash('sha256', json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }

    public function computeSourceRowIdentity(string $sourceSha256, int $sourceRowIndex): string
    {
        return $sourceSha256 . ':' . $sourceRowIndex;
    }

    public function computeNaturalKeyHash(
        string $datasetKey,
        ?string $desaKode,
        ?string $snapshotDate,
        array $naturalKeyDimensions = []
    ): ?string {
        if (!$desaKode || !$snapshotDate) {
            return null;
        }

        ksort($naturalKeyDimensions);

        $payload = [
            'dataset_key' => $datasetKey,
            'desa_kode' => (string)$desaKode,
            'snapshot_date' => (string)$snapshotDate,
            'dimensions' => $naturalKeyDimensions,
        ];

        return hash('sha256', json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }

    public function computeParsedPayloadHash(
        ?string $desaKode,
        ?string $snapshotDate,
        array $dimensions = [],
        array $measures = [],
        array $attributes = []
    ): string {
        ksort($dimensions);
        ksort($measures);
        ksort($attributes);

        $payload = [
            'desa_kode' => $desaKode,
            'snapshot_date' => $snapshotDate,
            'dimensions' => $dimensions,
            'measures' => $measures,
            'attributes' => $attributes,
        ];

        return hash('sha256', json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }
}
