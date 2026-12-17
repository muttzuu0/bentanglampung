<?php

namespace App\Services\Ingestion;

class ProdeskelNumberParser
{

    public function parse(mixed $rawValue, string $dataType = 'string', ?string $fieldName = null): array
    {

        if ($rawValue === null) {
            return ['value' => null, 'error' => null];
        }

        $str = trim((string)$rawValue);
        if ($str === '') {
            return ['value' => null, 'error' => null];
        }

        $lowerType = strtolower($dataType);

        if (in_array($lowerType, ['string', 'text', 'code', 'category', 'status', 'json', 'date', 'boolean'])) {
            return ['value' => $str, 'error' => null];
        }

        if (in_array($lowerType, ['integer', 'int', 'decimal', 'float', 'numeric'])) {
            return $this->parseNumeric($str, $lowerType, $fieldName);
        }

        return ['value' => $str, 'error' => null];
    }

    protected function parseNumeric(string $str, string $lowerType, ?string $fieldName): array
    {

        if (in_array(strtolower($str), ['-', 'n/a', 'na', 'null', 'none', '?'])) {
            return ['value' => null, 'error' => 'INVALID_NUMBER'];
        }

        $normalized = $str;

        $hasDot = str_contains($normalized, '.');
        $hasComma = str_contains($normalized, ',');

        if ($hasDot && $hasComma) {
            $lastDot = strrpos($normalized, '.');
            $lastComma = strrpos($normalized, ',');

            if ($lastComma > $lastDot) {

                $normalized = str_replace('.', '', $normalized);
                $normalized = str_replace(',', '.', $normalized);
            } else {

                $normalized = str_replace(',', '', $normalized);
            }
        } elseif ($hasComma) {

            $normalized = str_replace(',', '.', $normalized);
        } elseif ($hasDot) {

            $parts = explode('.', $normalized);
            if (count($parts) > 2) {

                $normalized = implode('', $parts);
            } elseif (count($parts) === 2) {

                if (in_array($lowerType, ['integer', 'int'])) {
                    if (strlen($parts[1]) === 3) {
                        $normalized = $parts[0] . $parts[1];
                    }
                } else {

                    if (strlen($parts[1]) === 3 && strlen($parts[0]) >= 1 && $parts[0] !== '0') {

                        $normalized = $parts[0] . $parts[1];
                    }
                }
            }
        }

        if (!is_numeric($normalized)) {
            return ['value' => null, 'error' => 'INVALID_NUMBER'];
        }

        if (in_array($lowerType, ['integer', 'int'])) {
            $floatVal = (float)$normalized;

            if (floor($floatVal) != $floatVal) {

                return ['value' => (int)round($floatVal), 'error' => null];
            }
            return ['value' => (int)$normalized, 'error' => null];
        }

        return ['value' => (float)$normalized, 'error' => null];
    }
}
