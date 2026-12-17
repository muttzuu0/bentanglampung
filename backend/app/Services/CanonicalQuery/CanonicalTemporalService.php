<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

class CanonicalTemporalService
{

    public function applyTemporalResolution(
        Builder $baseQuery,
        CanonicalQueryRequest $request,
        array $logicalSeriesCols,
        string $targetTable
    ): Builder {
        $mode = $request->temporalMode;

        if ($mode === 'timeseries') {
            if ($request->asOf) {
                $baseQuery->where('snapshot_date', '<=', $request->asOf);
            }
            if ($request->snapshotDate) {
                $baseQuery->where('snapshot_date', '=', $request->snapshotDate);
            }
            return $baseQuery;
        }

        if ($mode === 'exact') {
            if (empty($request->snapshotDate)) {
                throw new CanonicalValidationException("Parameter 'snapshot_date' (YYYY-MM-DD) is required when temporal_mode is 'exact'.");
            }
            $baseQuery->where('snapshot_date', '=', $request->snapshotDate);
            return $baseQuery;
        }

        $partitionCols = !empty($logicalSeriesCols) ? $logicalSeriesCols : ['desa_id'];
        if (!in_array('desa_id', $partitionCols, true) && !in_array('desa_kode', $partitionCols, true)) {
            array_unshift($partitionCols, 'desa_id');
        }

        if ($mode === 'as_of') {
            if (empty($request->asOf)) {
                throw new CanonicalValidationException("Parameter 'as_of' (YYYY-MM-DD) is required when temporal_mode is 'as_of'.");
            }
            $baseQuery->where('snapshot_date', '<=', $request->asOf);
        }

        $innerQuery = clone $baseQuery;
        $quotedPartitionCols = array_map(function ($c) {

            $clean = str_replace('"', '', trim($c));
            return "\"{$clean}\"";
        }, $partitionCols);

        $partitionSql = implode(', ', $quotedPartitionCols);
        $innerQuery->selectRaw("*, ROW_NUMBER() OVER (PARTITION BY {$partitionSql} ORDER BY snapshot_date DESC) as _rn");

        return DB::table(DB::raw("({$innerQuery->toSql()}) as latest_obs"))
            ->mergeBindings($innerQuery)
            ->where('_rn', 1);
    }

    public function extractTemporalMetadata(array $rows, CanonicalQueryRequest $request): array
    {
        if (empty($rows)) {
            return [
                'temporal_mode' => $request->temporalMode,
                'as_of_boundary' => $request->asOf,
                'exact_snapshot_date' => $request->snapshotDate,
                'selected_min_snapshot_date' => null,
                'selected_max_snapshot_date' => null,
                'distinct_snapshot_dates' => [],
                'observation_count' => 0,
            ];
        }

        $dates = [];
        foreach ($rows as $r) {
            $d = is_object($r) ? ($r->snapshot_date ?? null) : ($r['snapshot_date'] ?? null);
            if ($d) {
                $dates[] = substr((string)$d, 0, 10);
            }
        }

        $distinctDates = array_values(array_unique($dates));
        sort($distinctDates);

        return [
            'temporal_mode' => $request->temporalMode,
            'as_of_boundary' => $request->asOf,
            'exact_snapshot_date' => $request->snapshotDate,
            'selected_min_snapshot_date' => !empty($distinctDates) ? $distinctDates[0] : null,
            'selected_max_snapshot_date' => !empty($distinctDates) ? end($distinctDates) : null,
            'distinct_snapshot_dates' => $distinctDates,
            'observation_count' => count($rows),
        ];
    }
}
