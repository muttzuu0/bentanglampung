<?php

namespace App\Services\CanonicalQuery\DTO;

class CanonicalQueryResponse
{
    public function __construct(
        public array $metadata,
        public array $geography,
        public array $temporal,
        public mixed $data,
        public ?array $derivedMetadata = null,
        public ?array $provenanceSummary = null,
        public ?array $pagination = null
    ) {}

    public function toArray(): array
    {
        $res = [
            'status' => 'success',
            'metadata' => $this->metadata,
            'geography' => $this->geography,
            'temporal' => $this->temporal,
            'data' => $this->data,
        ];

        if ($this->derivedMetadata !== null) {
            $res['derived_metadata'] = $this->derivedMetadata;
        }

        if ($this->provenanceSummary !== null) {
            $res['provenance'] = $this->provenanceSummary;
        }

        if ($this->pagination !== null) {
            $res['pagination'] = $this->pagination;
        }

        return $res;
    }
}
