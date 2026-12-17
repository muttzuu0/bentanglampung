<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;

class CanonicalAggregationService
{

    public function aggregate(
        array $rows,
        array $indicatorDef,
        CanonicalQueryRequest $request,
        array $allowedDimensions
    ): array {
        $col = $indicatorDef['canonical_field'] ?? $indicatorDef['indicator_key'];
        $aggregationType = $indicatorDef['aggregation'] ?? 'sum';
        $dataType = $indicatorDef['data_type'] ?? 'integer';
        $isAdditive = ($aggregationType === 'sum');

        $filteredRows = $this->applyDimensionFilters($rows, $request->dimensionFilters, $allowedDimensions);

        if (empty($filteredRows)) {
            return [
                'value' => null,
                'is_empty' => true,
                'aggregation_method' => $aggregationType,
            ];
        }

        if ($request->groupByDimensions && !empty($allowedDimensions)) {
            return $this->groupByDimensions($filteredRows, $col, $isAdditive, $allowedDimensions, $indicatorDef);
        }

        if (!$isAdditive) {
            $isNumericRaw = in_array($dataType, ['integer', 'bigint', 'float', 'decimal', 'numeric'], true);

            if ($request->level === 'desa' && count($filteredRows) === 1) {
                $rawVal = is_object($filteredRows[0]) ? ($filteredRows[0]->{$col} ?? null) : ($filteredRows[0][$col] ?? null);
                if ($rawVal === null || $rawVal === '') {
                    return [
                        'value' => null,
                        'is_empty' => true,
                        'aggregation_method' => 'exact_observation',
                    ];
                }
                return [
                    'value' => $isNumericRaw ? (in_array($dataType, ['integer', 'bigint'], true) ? (int)round((float)$rawVal) : round((float)$rawVal, 4)) : $rawVal,
                    'is_scalar' => true,
                    'observation_count' => 1,
                    'aggregation_method' => 'exact_observation',
                ];
            }

            if ($isNumericRaw) {
                $sum = 0.0;
                $count = 0;
                foreach ($filteredRows as $r) {
                    $val = is_object($r) ? ($r->{$col} ?? null) : ($r[$col] ?? null);
                    if ($val !== null && $val !== '' && is_numeric($val)) {
                        $sum += (float)$val;
                        $count++;
                    }
                }
                if ($count === 0) {
                    return [
                        'value' => null,
                        'is_empty' => true,
                        'aggregation_method' => 'avg_raw',
                    ];
                }
                return [
                    'value' => round($sum / $count, 2),
                    'observation_count' => $count,
                    'aggregation_method' => 'avg_raw',
                ];
            }

            return $this->computeDistribution($filteredRows, $col);
        }

        $sum = 0.0;
        $count = 0;
        foreach ($filteredRows as $r) {
            $val = is_object($r) ? ($r->{$col} ?? null) : ($r[$col] ?? null);
            if ($val !== null) {
                $sum += (float)$val;
                $count++;
            }
        }

        if ($count === 0) {
            return [
                'value' => null,
                'is_empty' => true,
                'aggregation_method' => 'sum',
            ];
        }

        $finalValue = in_array($dataType, ['integer', 'bigint'], true) ? (int)round($sum) : round($sum, 4);

        return [
            'value' => $finalValue,
            'observation_count' => $count,
            'aggregation_method' => 'sum',
        ];
    }

    protected function applyDimensionFilters(array $rows, array $filters, array $allowedDimensions): array
    {
        if (empty($filters)) {
            return $rows;
        }

        $res = [];
        foreach ($rows as $r) {
            $matches = true;
            foreach ($filters as $dimKey => $filterVal) {
                if (!in_array($dimKey, $allowedDimensions, true)) {
                    continue;
                }
                $rowVal = is_object($r) ? ($r->{$dimKey} ?? null) : ($r[$dimKey] ?? null);
                if ((string)$rowVal !== (string)$filterVal) {
                    $matches = false;
                    break;
                }
            }
            if ($matches) {
                $res[] = $r;
            }
        }

        return $res;
    }

    protected function computeDistribution(array $rows, string $col): array
    {
        $distribution = [];
        $totalObservations = 0;

        foreach ($rows as $r) {
            $val = is_object($r) ? ($r->{$col} ?? null) : ($r[$col] ?? null);
            if ($val === null || $val === '') {
                $key = 'Tidak Ada Data';
            } else {
                $key = (string)$val;
            }

            if (!isset($distribution[$key])) {
                $distribution[$key] = 0;
            }
            $distribution[$key]++;
            $totalObservations++;
        }

        $items = [];
        foreach ($distribution as $category => $freq) {
            $pct = $totalObservations > 0 ? round(($freq / $totalObservations) * 100.0, 2) : 0.0;
            $items[] = [
                'category' => $category,
                'frequency' => $freq,
                'percentage' => $pct,
            ];
        }

        usort($items, fn($a, $b) => $b['frequency'] <=> $a['frequency']);

        return [
            'value' => null,
            'is_distribution' => true,
            'aggregation_method' => 'distribution',
            'distinct_value_count' => count($items),
            'total_observations' => $totalObservations,
            'distribution' => $items,
        ];
    }

    protected function groupByDimensions(
        array $rows,
        string $col,
        bool $isAdditive,
        array $dimensions,
        array $indicatorDef
    ): array {
        $groups = [];

        foreach ($rows as $r) {
            $groupKeyParts = [];
            $dimValues = [];
            foreach ($dimensions as $dim) {
                $val = is_object($r) ? ($r->{$dim} ?? '') : ($r[$dim] ?? '');
                $groupKeyParts[] = "{$dim}:{$val}";
                $dimValues[$dim] = $val;
            }
            $groupKey = implode('|', $groupKeyParts);

            if (!isset($groups[$groupKey])) {
                $groups[$groupKey] = [
                    'dimensions' => $dimValues,
                    'rows' => [],
                ];
            }
            $groups[$groupKey]['rows'][] = $r;
        }

        $breakdown = [];
        foreach ($groups as $g) {
            if ($isAdditive) {
                $sum = 0.0;
                $c = 0;
                foreach ($g['rows'] as $r) {
                    $v = is_object($r) ? ($r->{$col} ?? null) : ($r[$col] ?? null);
                    if ($v !== null) {
                        $sum += (float)$v;
                        $c++;
                    }
                }
                $breakdown[] = [
                    'dimensions' => $g['dimensions'],
                    'value' => $c > 0 ? round($sum, 4) : null,
                    'observation_count' => $c,
                ];
            } else {
                $breakdown[] = [
                    'dimensions' => $g['dimensions'],
                    'distribution' => $this->computeDistribution($g['rows'], $col)['distribution'],
                    'observation_count' => count($g['rows']),
                ];
            }
        }

        return [
            'value' => null,
            'is_grouped' => true,
            'grouped_by' => $dimensions,
            'breakdown' => $breakdown,
        ];
    }
}
