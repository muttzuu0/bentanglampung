<?php

namespace App\Services\Ingestion;

use App\Models\System\DatasetRegistry;
use RuntimeException;

class DefinitionParityService
{

    public function verifyParityAndGetHashes(): array
    {
        $configDatasets = config('canonical_datasets.datasets');
        if (empty($configDatasets)) {
            throw new RuntimeException("Canonical datasets config is empty or missing.");
        }

        $dbDatasets = DatasetRegistry::all()->keyBy('dataset_key');
        if ($dbDatasets->count() !== count($configDatasets)) {
            throw new RuntimeException(sprintf(
                "Parity mismatch: Config has %d datasets, Database has %d datasets.",
                count($configDatasets),
                $dbDatasets->count()
            ));
        }

        $definitionHashes = [];

        foreach ($configDatasets as $configDef) {
            $key = $configDef['dataset_key'] ?? null;
            if (!$key || !$dbDatasets->has($key)) {
                throw new RuntimeException("Parity mismatch: Dataset '{$key}' exists in config but not in database.");
            }

            $dbDef = $dbDatasets->get($key);

            if ($configDef['source_path'] !== $dbDef->source_path) {
                throw new RuntimeException("Parity mismatch for '{$key}': source_path differs. Config: '{$configDef['source_path']}', DB: '{$dbDef->source_path}'");
            }

            if ($configDef['source_hash'] !== $dbDef->source_hash) {
                throw new RuntimeException("Parity mismatch for '{$key}': source_hash differs. Config: '{$configDef['source_hash']}', DB: '{$dbDef->source_hash}'");
            }

            if ($configDef['geography_strategy'] !== $dbDef->geography_strategy) {
                throw new RuntimeException("Parity mismatch for '{$key}': geography_strategy differs.");
            }

            $definitionHashes[$key] = $this->computeDefinitionHash($dbDef->toArray());
        }

        return $definitionHashes;
    }

    public function computeDefinitionHash(array $definition): string
    {

        $normalized = [
            'dataset_key' => $definition['dataset_key'] ?? '',
            'source_path' => $definition['source_path'] ?? '',
            'source_hash' => $definition['source_hash'] ?? '',
            'dataset_type' => $definition['dataset_type'] ?? '',
            'geography_strategy' => $definition['geography_strategy'] ?? '',
            'temporal_field' => $definition['temporal_field'] ?? '',
            'temporal_type' => $definition['temporal_type'] ?? '',
            'dimension_fields' => $definition['dimension_fields'] ?? [],
            'natural_key' => $definition['natural_key'] ?? [],
            'indicator_definitions' => $definition['indicator_definitions'] ?? [],
            'attribute_definitions' => $definition['attribute_definitions'] ?? [],
        ];

        return hash('sha256', json_encode($normalized, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }
}
