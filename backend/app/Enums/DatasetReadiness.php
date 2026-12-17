<?php

namespace App\Enums;

enum DatasetReadiness: string
{
    case READY = 'READY';
    case BLOCKED = 'BLOCKED';
    case NOT_IMPLEMENTED = 'NOT_IMPLEMENTED';

    public function description(): string
    {
        return match($this) {
            self::READY => 'Dataset is fully implemented, verified, and safe to publish.',
            self::BLOCKED => 'Dataset implementation is blocked due to missing ETL, schemas, or unclear business semantics.',
            self::NOT_IMPLEMENTED => 'Dataset publisher has not been implemented yet.',
        };
    }
}
