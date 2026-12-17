<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

class PublicGuideController extends Controller
{
    public function download(Request $request): BinaryFileResponse|Response
    {
        $configuredPath = config('filesystems.public_guide_pdf_path');
        $candidates = array_values(array_filter([
            is_string($configuredPath) && $configuredPath !== '' ? $configuredPath : null,
            storage_path('app/public/Panduan_Publik_Bentang_Lampung.pdf'),
            base_path('../frontend/public/Panduan_Publik_Bentang_Lampung.pdf'),
            public_path('Panduan_Publik_Bentang_Lampung.pdf'),
        ]));

        $filePath = null;
        foreach ($candidates as $candidate) {
            if (is_file($candidate) && is_readable($candidate) && filesize($candidate) > 1024) {
                $filePath = $candidate;
                break;
            }
        }

        if ($filePath === null) {
            return response()->json([
                'message' => 'Dokumen panduan publik tidak ditemukan.',
            ], 404);
        }

        $filename = 'Panduan_Publik_Bentang_Lampung.pdf';
        $headers = [
            'Content-Type' => 'application/pdf',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
            'X-Content-Type-Options' => 'nosniff',
        ];

        if ($request->boolean('inline')) {
            return response()->file($filePath, array_merge($headers, [
                'Content-Disposition' => 'inline; filename="' . $filename . '"',
            ]));
        }

        return response()->download($filePath, $filename, $headers);
    }
}
