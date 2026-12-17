<?php

namespace App\Services\Publishing\Publishers;

use App\Services\Publishing\DatasetPublisher;
use App\Models\System\DataSubmission;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

class StatistikPendudukPublisher implements DatasetPublisher
{
    public function getIdentifier(): string
    {
        return 'STATISTIK_PENDUDUK';
    }

    public function publish(DataSubmission $submission): void
    {

        DB::transaction(function () use ($submission) {
            $records = $submission->records()->get();
            $upsertData = [];
            $now = Carbon::now();

            foreach ($records as $record) {
                $payload = $record->payload;

                if (!isset($payload['tanggal_update'])) {
                    throw new \InvalidArgumentException("Missing 'tanggal_update' in payload for record {$record->id}");
                }

                $upsertData[] = [
                    'id' => Str::uuid()->toString(),
                    'desa_id' => $record->desa_id,
                    'tanggal_update' => $payload['tanggal_update'],
                    'jumlah_penduduk' => $payload['jumlah_penduduk'] ?? null,
                    'laki_laki' => $payload['laki_laki'] ?? null,
                    'perempuan' => $payload['perempuan'] ?? null,
                    'jumlah_kk' => $payload['jumlah_kk'] ?? null,
                    'kepadatan' => $payload['kepadatan'] ?? null,
                    'staging_raw_id' => $payload['staging_raw_id'] ?? Str::uuid()->toString(),
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            if (empty($upsertData)) {
                return;
            }

            DB::table('operasional.statistik_penduduk')->upsert(
                $upsertData,
                ['desa_id', 'tanggal_update'],
                ['jumlah_penduduk', 'laki_laki', 'perempuan', 'jumlah_kk', 'kepadatan', 'staging_raw_id', 'updated_at']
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
            $tanggalUpdate = $payload['tanggal_update'] ?? null;
            $desaId = $record->desa_id;

            if (!$tanggalUpdate) continue;

            $existing = DB::table('operasional.statistik_penduduk')
                ->where('desa_id', $desaId)
                ->where('tanggal_update', $tanggalUpdate)
                ->first();

            $preview[] = [
                'desa_id' => $desaId,
                'tanggal_update' => $tanggalUpdate,
                'action' => $existing ? 'UPDATE' : 'INSERT',
                'before' => $existing ? (array)$existing : null,
                'after' => [
                    'jumlah_penduduk' => $payload['jumlah_penduduk'] ?? null,
                    'laki_laki' => $payload['laki_laki'] ?? null,
                    'perempuan' => $payload['perempuan'] ?? null,
                    'jumlah_kk' => $payload['jumlah_kk'] ?? null,
                    'kepadatan' => $payload['kepadatan'] ?? null,
                ]
            ];
        }

        return $preview;
    }
}
