<?php

namespace App\Services\Publishing;

use App\Models\System\DataSubmission;

interface DatasetPublisher
{

    public function getIdentifier(): string;

    public function publish(DataSubmission $submission): void;

    public function rollback(DataSubmission $submission): void;

    public function generatePreview(DataSubmission $submission): array;
}
