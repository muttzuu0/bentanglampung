<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Publishing\CanonicalAdminImportService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EtlController extends Controller
{
    public function import(Request $request, CanonicalAdminImportService $canonicalImport): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->roles()->where('kode', 'SUPER_ADMIN')->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses ditolak. Publikasi langsung ke database kanonik hanya diizinkan untuk Super Admin.',
            ], 403);
        }

        $request->validate([
            'file' => 'required|file|mimes:csv,txt,xlsx|max:20480',
            'domain' => 'required|string|max:120',
            'mode' => 'sometimes|string|in:upsert,insert_only',
        ]);

        $domain = trim((string) $request->input('domain'));
        $mode = (string) $request->input('mode', 'upsert');

        try {
            $result = $canonicalImport->import($request->file('file'), $domain, $request, $mode);

            return response()->json($result, 200);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        } catch (Exception $e) {
            \Log::error('Canonical ETL Import failed', [
                'domain' => $domain,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => config('app.debug')
                    ? 'Gagal mempublikasikan data ke database kanonik: ' . $e->getMessage()
                    : 'Gagal mempublikasikan data ke database kanonik. Silakan periksa log server.',
            ], 500);
        }
    }

    public function template(Request $request, string $datasetKey, CanonicalAdminImportService $canonicalImport): StreamedResponse|JsonResponse
    {
        $scope = strtolower((string) $request->query('scope', 'full'));
        $scope = $scope === 'blank' ? 'blank' : 'full';

        try {
            $template = $canonicalImport->buildTemplate($datasetKey, $scope);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 404);
        }

        $safeName = preg_replace('/[^a-zA-Z0-9_-]+/', '_', $template['dataset_key']);
        $suffix = $scope === 'blank' ? '_kosong_2630_desa' : '_lengkap';
        $fileName = "template_{$safeName}{$suffix}.csv";

        return response()->stream(function () use ($template) {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }

            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $template['headers']);
            foreach ($template['rows'] as $row) {
                fputcsv($out, array_map([$this, 'neutralizeSpreadsheetFormula'], $row));
            }
            fclose($out);
        }, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
        ]);
    }

    private function neutralizeSpreadsheetFormula(mixed $value): mixed
    {
        if (!is_string($value) || $value === '') {
            return $value;
        }

        if (preg_match('/^[=+\-@\t\r]/', $value) === 1) {
            return "'" . $value;
        }

        return $value;
    }
}
