<?php

namespace App\Services\CanonicalQuery\DTO;

class CanonicalQueryRequest
{
    public function __construct(
        public string $datasetKey,
        public ?string $indicatorKey = null,
        public string $level = 'provinsi',
        public ?string $kode = '18',
        public string $temporalMode = 'latest',
        public ?string $asOf = null,
        public ?string $snapshotDate = null,
        public array $dimensionFilters = [],
        public bool $groupByDimensions = false,
        public bool $includeProvenance = false,
        public int $page = 1,
        public int $perPage = 100
    ) {
        $this->perPage = min(max($this->perPage, 1), 1000);
        $this->page = max($this->page, 1);
        $this->temporalMode = in_array($this->temporalMode, ['latest', 'as_of', 'exact', 'timeseries'], true)
            ? $this->temporalMode
            : 'latest';
    }

    public static function fromArray(array $params): self
    {
        $indicator = isset($params['indicator_key']) ? (string)$params['indicator_key'] : (isset($params['indicator']) ? (string)$params['indicator'] : null);
        return new self(
            datasetKey: (string)($params['dataset_key'] ?? ''),
            indicatorKey: $indicator,
            level: (string)($params['level'] ?? 'provinsi'),
            kode: isset($params['kode']) ? (string)$params['kode'] : '18',
            temporalMode: (string)($params['temporal_mode'] ?? 'latest'),
            asOf: isset($params['as_of']) ? (string)$params['as_of'] : null,
            snapshotDate: isset($params['snapshot_date']) ? (string)$params['snapshot_date'] : null,
            dimensionFilters: (array)($params['dimensions'] ?? ($params['dimension_filters'] ?? [])),
            groupByDimensions: filter_var($params['group_by_dimensions'] ?? false, FILTER_VALIDATE_BOOLEAN),
            includeProvenance: filter_var($params['include_provenance'] ?? false, FILTER_VALIDATE_BOOLEAN),
            page: (int)($params['page'] ?? 1),
            perPage: (int)($params['per_page'] ?? 100)
        );
    }
}
