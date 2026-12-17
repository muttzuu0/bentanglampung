<?php

namespace App\Services\Ingestion;

use DateTime;
use DateTimeZone;

class ProdeskelDateParser
{
    protected int $minYear;
    protected ?string $maxDate;
    protected int $futureAllowanceDays;

    public function __construct(int $minYear = 1990, ?string $referenceDate = null, int $futureAllowanceDays = 0)
    {
        $this->minYear = $minYear;
        $this->futureAllowanceDays = $futureAllowanceDays;

        $tz = new DateTimeZone(config('app.timezone', 'Asia/Jakarta'));
        if ($referenceDate !== null) {
            $dt = new DateTime($referenceDate, $tz);
        } else {
            $dt = new DateTime('now', $tz);
        }

        if ($futureAllowanceDays > 0) {
            $dt->modify("+{$futureAllowanceDays} days");
        }
        $this->maxDate = $dt->format('Y-m-d');
    }

    public function setReferenceDate(string $referenceDate, int $futureAllowanceDays = 0): void
    {
        $tz = new DateTimeZone(config('app.timezone', 'Asia/Jakarta'));
        $dt = new DateTime($referenceDate, $tz);
        if ($futureAllowanceDays > 0) {
            $dt->modify("+{$futureAllowanceDays} days");
        }
        $this->maxDate = $dt->format('Y-m-d');
        $this->futureAllowanceDays = $futureAllowanceDays;
    }

    public function getMaxDate(): ?string
    {
        return $this->maxDate;
    }

    public function parse(?string $rawDate): array
    {
        if ($rawDate === null) {
            return [
                'parsed_date' => null,
                'status' => 'MISSING_DATE',
                'error_code' => 'MISSING_REQUIRED_FIELD'
            ];
        }

        $trimmed = trim($rawDate);
        if ($trimmed === '') {
            return [
                'parsed_date' => null,
                'status' => 'MISSING_DATE',
                'error_code' => 'MISSING_REQUIRED_FIELD'
            ];
        }

        $day = null;
        $month = null;
        $year = null;

        if (preg_match('/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/', $trimmed, $matches)) {
            $day = (int)$matches[1];
            $month = (int)$matches[2];
            $year = (int)$matches[3];
        } elseif (preg_match('/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/', $trimmed, $matches)) {
            $year = (int)$matches[1];
            $month = (int)$matches[2];
            $day = (int)$matches[3];
        } else {
            return [
                'parsed_date' => null,
                'status' => 'INVALID_DATE',
                'error_code' => 'INVALID_DATE'
            ];
        }

        if (!checkdate($month, $day, $year)) {
            return [
                'parsed_date' => null,
                'status' => 'INVALID_DATE',
                'error_code' => 'INVALID_DATE'
            ];
        }

        $formatted = sprintf('%04d-%02d-%02d', $year, $month, $day);

        if ($year < $this->minYear) {
            return [
                'parsed_date' => $formatted,
                'status' => 'IMPLAUSIBLE_DATE',
                'error_code' => 'IMPLAUSIBLE_DATE'
            ];
        }

        if ($this->maxDate !== null && $formatted > $this->maxDate) {
            return [
                'parsed_date' => $formatted,
                'status' => 'REJECT_FUTURE_DATE',
                'error_code' => 'REJECT_FUTURE_DATE'
            ];
        }

        return [
            'parsed_date' => $formatted,
            'status' => 'VALID',
            'error_code' => null
        ];
    }
}
