<?php

namespace App\Services\Publishing;

use App\Enums\DatasetReadiness;
use Illuminate\Support\Facades\DB;

class DatasetPublisherRegistry
{

    protected array $publishers = [];

    public function __construct(iterable $publishers = [])
    {
        foreach ($publishers as $publisher) {
            $this->register($publisher);
        }
    }

    public function register(DatasetPublisher $publisher): void
    {
        $id = $publisher->getIdentifier();
        if ($this->getStatus($id) !== DatasetReadiness::READY) {
            throw new \RuntimeException("Cannot register publisher for dataset {$id}. Status is not READY.");
        }
        $this->publishers[$id] = $publisher;
    }

    public function getPublisher(string $identifier): ?DatasetPublisher
    {
        if (isset($this->publishers[$identifier])) {
            return $this->publishers[$identifier];
        }

        $lower = strtolower($identifier);
        if (isset($this->publishers[$lower])) {
            return $this->publishers[$lower];
        }

        $upper = strtoupper($identifier);
        if (isset($this->publishers[$upper])) {
            return $this->publishers[$upper];
        }

        if ($lower === 'kependudukan_penduduk_kk' && isset($this->publishers['STATISTIK_PENDUDUK'])) {
            return $this->publishers['STATISTIK_PENDUDUK'];
        }

        return null;
    }

    public function getRegisteredIdentifiers(): array
    {
        return array_keys($this->publishers);
    }

    public function getStatus(string $identifier): DatasetReadiness
    {
        $dataset = DB::table('system.dataset_registries')
            ->where('dataset_key', $identifier)
            ->orWhereRaw("legacy_keys @> ?", [json_encode([$identifier])])
            ->first();

        if (!$dataset) {
            return DatasetReadiness::NOT_IMPLEMENTED;
        }

        $exists = DB::table('information_schema.tables')
            ->where('table_schema', $dataset->target_schema ?? 'operasional')
            ->where('table_name', $dataset->target_table)
            ->exists();

        return $exists ? DatasetReadiness::READY : DatasetReadiness::NOT_IMPLEMENTED;
    }

    public function getAllStatuses(): array
    {
        return DB::table('system.dataset_registries')
            ->get()
            ->mapWithKeys(function ($dataset) {
                return [$dataset->dataset_key => $this->getStatus($dataset->dataset_key)];
            })
            ->toArray();
    }
}
