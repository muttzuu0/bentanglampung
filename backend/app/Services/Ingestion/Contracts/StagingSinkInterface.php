<?php

namespace App\Services\Ingestion\Contracts;

interface StagingSinkInterface
{

    public function recordFileStart(string $datasetKey, array $fileMeta): string;

    public function stageRow(array $rawRowData, ?array $parsedRowData): void;

    public function flush(): void;

    public function recordFileEnd(string $datasetKey, array $fileSummary): void;
}
