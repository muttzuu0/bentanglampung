<?php

namespace App\Services\Publishing\Publishers;

use App\Services\Publishing\DatasetPublisher;
use App\Models\System\DataSubmission;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;
use InvalidArgumentException;

class GenericDatasetPublisher implements DatasetPublisher
{
    private string $identifier;
    private string $targetTable;
    private array $uniqueKeys;
    private array $allowedUpdateColumns;

    public function __init__(string $identifier, string $targetTable, array $uniqueKeys, array $allowedUpdateColumns)
    {
        $this->identifier = $identifier;
        $this->targetTable = $targetTable;
        $this->uniqueKeys = $uniqueKeys;
        $this->allowedUpdateColumns = $allowedUpdateColumns;
    }

    public function __construct(string $identifier, string $targetTable, array $uniqueKeys, array $allowedUpdateColumns)
    {
        $this->identifier = $identifier;
        $this->targetTable = $targetTable;
        $this->uniqueKeys = $uniqueKeys;
        $this->allowedUpdateColumns = $allowedUpdateColumns;
    }

    public function getIdentifier(): string
    {
        return $this->identifier;
    }

    public function publish(DataSubmission $submission): void
    {
        DB::transaction(function () use ($submission) {
            $records = $submission->records()->get();
            $upsertData = [];
            $now = Carbon::now();

            foreach ($records as $record) {
                $payload = $record->payload;

                foreach ($this->uniqueKeys as $key) {
                    if ($key === 'desa_id') continue;
                    if (!array_key_exists($key, $payload)) {
                        throw new InvalidArgumentException("Missing '{$key}' in payload for record {$record->id}");
                    }
                }

                $row = [
                    'id' => Str::uuid()->toString(),
                    'desa_id' => $record->desa_id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                foreach ($this->uniqueKeys as $key) {
                    if ($key === 'desa_id') continue;
                    $row[$key] = $payload[$key];
                }

                foreach ($this->allowedUpdateColumns as $col) {
                    if ($col === 'updated_at') continue;
                    $val = $payload[$col] ?? null;
                    $row[$col] = is_array($val) ? json_encode($val) : $val;
                }

                $upsertData[] = $row;
            }

            if (empty($upsertData)) {
                return;
            }

            $updateColumns = $this->allowedUpdateColumns;
            if (!in_array('updated_at', $updateColumns)) {
                $updateColumns[] = 'updated_at';
            }

            DB::table($this->targetTable)->upsert(
                $upsertData,
                $this->uniqueKeys,
                $updateColumns
            );
        });
    }

    public function rollback(DataSubmission $submission): void
    {

    }

    public function generatePreview(DataSubmission $submission): array
    {
        $records = $submission->records()->get();
        $preview = [];

        foreach ($records as $record) {
            $payload = $record->payload;

            $query = DB::table($this->targetTable)
                ->where('desa_id', $record->desa_id);

            foreach ($this->uniqueKeys as $key) {
                if ($key === 'desa_id') continue;
                if (!isset($payload[$key])) continue 2;
                $query->where($key, $payload[$key]);
            }

            $existing = $query->first();

            $after = [];
            foreach ($this->allowedUpdateColumns as $col) {
                if ($col === 'updated_at') continue;
                $val = $payload[$col] ?? null;
                $after[$col] = is_array($val) ? json_encode($val) : $val;
            }

            $previewRow = [
                'desa_id' => $record->desa_id,
                'action' => $existing ? 'UPDATE' : 'INSERT',
                'before' => $existing ? (array)$existing : null,
                'after' => $after
            ];

            foreach ($this->uniqueKeys as $key) {
                if ($key === 'desa_id') continue;
                $previewRow[$key] = $payload[$key];
            }

            $preview[] = $previewRow;
        }

        return $preview;
    }
}
