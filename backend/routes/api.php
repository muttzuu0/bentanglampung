<?php

use App\Http\Controllers\Api\MasterData\DesaController;
use App\Http\Controllers\Api\MasterData\KabupatenController;
use App\Http\Controllers\Api\MasterData\KecamatanController;
use App\Http\Controllers\Api\MasterData\ProvinsiController;
use App\Http\Controllers\Api\Operasional\ApbDesaController;
use App\Http\Controllers\Api\Operasional\FasilitasKesehatanController;
use App\Http\Controllers\Api\Operasional\FasilitasPendidikanController;
use App\Http\Controllers\Api\Operasional\InfrastrukturController;
use App\Http\Controllers\Api\Operasional\KesejahteraanController;
use App\Http\Controllers\Api\Operasional\MataPencaharianController;
use App\Http\Controllers\Api\Operasional\ProduksiController;
use App\Http\Controllers\Api\Operasional\SanitasiController;
use App\Http\Controllers\Api\Operasional\StatistikPendudukController;
use App\Http\Controllers\Api\Operasional\SumberAirController;
use App\Http\Controllers\Api\Operasional\TenagaKerjaController;
use App\Http\Controllers\Api\Operasional\TenagaMedisController;
use App\Http\Controllers\Api\System\AuthController;
use App\Http\Controllers\Api\System\MfaController;
use App\Http\Controllers\Api\EtlController;
use App\Http\Controllers\Api\GisController;
use App\Http\Controllers\Api\Admin\ProduksiAdminController;
use App\Http\Controllers\Api\PublicDataCatalogController;
use App\Http\Controllers\Api\PublicGuideController;
use App\Http\Controllers\Api\ContactController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.v1.')->group(function (): void {
    Route::get('public/data-catalog', [PublicDataCatalogController::class, 'index'])->name('public.data-catalog');
    Route::get('public/panduan-pdf', [PublicGuideController::class, 'download'])->name('public.panduan-pdf');
    Route::post('public/contact', [ContactController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('public.contact.store');

    Route::prefix('public/gis')->name('public.gis.')->group(function (): void {
        Route::get('provinsi', [GisController::class, 'provinsi'])->name('provinsi');
        Route::get('kabupaten', [GisController::class, 'kabupaten'])->name('kabupaten');
        Route::get('kecamatan', [GisController::class, 'kecamatan'])->name('kecamatan');
        Route::get('desa', [GisController::class, 'desa'])->name('desa');
        Route::get('search', [GisController::class, 'search'])->name('search');
        Route::get('datasets', [GisController::class, 'datasets'])->name('datasets');
        Route::get('tematik/{dataset}', [GisController::class, 'tematik'])->name('tematik');
    });

    Route::prefix('public/canonical')->name('public.canonical.')->group(function (): void {
        Route::get('datasets', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'datasets'])->name('datasets');
        Route::get('availability', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'availability'])->name('availability');
        Route::get('data/{dataset_key}', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'data'])->name('data');
        Route::get('timeseries/{dataset_key}', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'timeseries'])->name('timeseries');
        Route::get('wilayah/{level}/{kode}/summary', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'summary'])->name('summary');
        Route::get('fact/{dataset_key}/{fact_id}', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'fact'])->name('fact');
        Route::get('webgis/layer', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'webgisLayer'])->name('webgis.layer');
        Route::get('dashboard', [\App\Http\Controllers\Api\Canonical\CanonicalApiController::class, 'dashboard'])->name('dashboard');
    });

    Route::post('auth/login', [AuthController::class, 'login'])
        ->middleware(['web', 'throttle:login'])
        ->name('auth.login');

    Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword'])
        ->middleware(['throttle:email-resend'])
        ->name('auth.forgot-password');

    Route::post('auth/reset-password', [AuthController::class, 'resetPassword'])
        ->middleware(['throttle:login'])
        ->name('auth.reset-password');

    Route::post('auth/verify-2fa', [AuthController::class, 'verify2fa'])
        ->middleware(['web', 'throttle:2fa'])
        ->name('auth.verify2fa');

    Route::post('auth/force-change-password', [AuthController::class, 'forceChangePassword'])
        ->middleware(['web', 'throttle:email-resend'])
        ->name('auth.forceChangePassword');

    Route::post('auth/mfa/email/request', [MfaController::class, 'requestEmailOtp'])
        ->middleware(['web', 'throttle:email-resend'])
        ->name('auth.mfa.email.request');

    Route::post('auth/mfa/email/verify', [MfaController::class, 'verifyEmailOtp'])
        ->middleware(['web', 'throttle:2fa'])
        ->name('auth.mfa.email.verify');

    Route::middleware(['auth:sanctum', 'absolute_timeout'])->prefix('auth/mfa/email/setup')->name('auth.mfa.email.setup.')->group(function (): void {
        Route::post('request', [MfaController::class, 'requestEmailVerification'])
            ->middleware('throttle:email-resend')
            ->name('request');
        Route::post('verify', [MfaController::class, 'verifyEmailVerification'])
            ->middleware('throttle:2fa')
            ->name('verify');
    });

    Route::middleware(['auth:sanctum', 'absolute_timeout'])->prefix('auth')->name('auth.')->group(function (): void {
        Route::get('me', [AuthController::class, 'me'])->name('me');
        Route::post('logout', [AuthController::class, 'logout'])->name('logout');
        Route::post('logout-other-devices', [AuthController::class, 'logoutOtherDevices'])->name('logout-other-devices');
        Route::post('trust-device', [AuthController::class, 'trustDevice'])->name('trust-device');
        Route::put('profile', [AuthController::class, 'updateProfile'])->name('profile.update');
        Route::put('password', [AuthController::class, 'changePassword'])->name('password.update');

        Route::get('mfa/trusted-devices', [MfaController::class, 'listTrustedDevices'])->name('mfa.trusted-devices.index');
        Route::delete('mfa/trusted-devices', [MfaController::class, 'revokeAllTrustedDevices'])->name('mfa.trusted-devices.revoke-all');
        Route::delete('mfa/trusted-devices/{id}', [MfaController::class, 'revokeTrustedDevice'])->whereNumber('id')->name('mfa.trusted-devices.revoke');
    });

    Route::prefix('master')->name('master.')->group(function (): void {
        Route::get('provinsi', [ProvinsiController::class, 'index'])
            ->name('provinsi.index');

        Route::get('provinsi/{id}', [ProvinsiController::class, 'show'])
            ->whereNumber('id')
            ->name('provinsi.show');

        Route::get('kabupaten', [KabupatenController::class, 'index'])
            ->name('kabupaten.index');

        Route::get('kecamatan', [KecamatanController::class, 'index'])
            ->name('kecamatan.index');

        Route::get('desa', [DesaController::class, 'index'])
            ->name('desa.index');
    });

    Route::middleware(['auth:sanctum', 'permission:OPERATOR'])->prefix('operator')->name('operator.')->group(function (): void {

        Route::get('dashboard', [\App\Http\Controllers\Api\Operator\OperatorDashboardController::class, 'index'])->name('dashboard');

        Route::post('etl/import', [EtlController::class, 'import'])->name('etl.import');

        Route::get('submissions', [\App\Http\Controllers\Api\Operator\OperatorSubmissionController::class, 'index'])->name('submissions.index');
        Route::get('submissions/{id}', [\App\Http\Controllers\Api\Operator\OperatorSubmissionController::class, 'show'])->name('submissions.show');
    });

    Route::middleware(['auth:sanctum', 'permission:OPERASIONAL_VIEW'])->prefix('gis')->name('gis.')->group(function (): void {
        Route::get('kabupaten', [GisController::class, 'kabupaten'])->name('kabupaten');
        Route::get('kecamatan', [GisController::class, 'kecamatan'])->name('kecamatan');
        Route::get('desa', [GisController::class, 'desa'])->name('desa');
        Route::get('search', [GisController::class, 'search'])->name('search');
    });

    Route::middleware('auth:sanctum')->prefix('operasional')->name('operasional.')->group(function (): void {
        Route::get('apb_desa', [ApbDesaController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('apb_desa/{id}', [ApbDesaController::class, 'show'])->whereNumber('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('statistik_penduduk', [StatistikPendudukController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('statistik_penduduk/{id}', [StatistikPendudukController::class, 'show'])->whereNumber('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('kesejahteraan', [KesejahteraanController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('kesejahteraan/{id}', [KesejahteraanController::class, 'show'])->whereNumber('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('produksi', [ProduksiController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('produksi/{id}', [ProduksiController::class, 'show'])->whereNumber('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('mata_pencaharian', [MataPencaharianController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('mata_pencaharian/{id}', [MataPencaharianController::class, 'show'])->whereNumber('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('tenaga_kerja', [TenagaKerjaController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('tenaga_kerja/{id}', [TenagaKerjaController::class, 'show'])->whereNumber('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('tenaga_medis', [TenagaMedisController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('tenaga_medis/{id}', [TenagaMedisController::class, 'show'])->whereNumber('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('sanitasi', [SanitasiController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('sanitasi/{id}', [SanitasiController::class, 'show'])->whereUuid('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('sumber_air', [SumberAirController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('sumber_air/{id}', [SumberAirController::class, 'show'])->whereUuid('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('infrastruktur', [InfrastrukturController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('infrastruktur/{id}', [InfrastrukturController::class, 'show'])->whereUuid('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('fasilitas_pendidikan', [FasilitasPendidikanController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('fasilitas_pendidikan/{id}', [FasilitasPendidikanController::class, 'show'])->whereUuid('id')->middleware('permission:OPERASIONAL_VIEW');

        Route::get('fasilitas_kesehatan', [FasilitasKesehatanController::class, 'index'])->middleware('permission:OPERASIONAL_VIEW');
        Route::get('fasilitas_kesehatan/{id}', [FasilitasKesehatanController::class, 'show'])->whereUuid('id')->middleware('permission:OPERASIONAL_VIEW');
    });

    Route::middleware(['auth:sanctum', 'permission:SUPER_ADMIN'])->prefix('admin')->name('admin.')->group(function (): void {

        Route::get('dashboard', [\App\Http\Controllers\Api\Admin\AdminDashboardController::class, 'index'])->name('dashboard.index');
        Route::get('notifications', [\App\Http\Controllers\Api\Admin\AdminNotificationController::class, 'index'])->name('notifications.index');
        Route::get('wilayah/directory', [\App\Http\Controllers\Api\Admin\AdminWilayahDirectoryController::class, 'index'])->name('wilayah.directory');

        Route::get('contacts', [ContactController::class, 'index'])->name('contacts.index');
        Route::post('contacts/mark-all-read', [ContactController::class, 'markAllRead'])->name('contacts.mark-all-read');
        Route::put('contacts/{contact}', [ContactController::class, 'update'])->name('contacts.update');
        Route::delete('contacts/{contact}', [ContactController::class, 'destroy'])->name('contacts.destroy');

        Route::post('etl/import', [EtlController::class, 'import'])->name('etl.import');
        Route::get('etl/template/{datasetKey}', [EtlController::class, 'template'])->name('etl.template');

        Route::get('approvals', [\App\Http\Controllers\Api\Admin\ApprovalController::class, 'index'])->name('approvals.index');
        Route::get('approvals/{id}', [\App\Http\Controllers\Api\Admin\ApprovalController::class, 'show'])->name('approvals.show');
        Route::get('approvals/{id}/preview', [\App\Http\Controllers\Api\Admin\ApprovalController::class, 'preview'])->name('approvals.preview');
        Route::post('approvals/{id}/approve', [\App\Http\Controllers\Api\Admin\ApprovalController::class, 'approve'])->name('approvals.approve');
        Route::post('approvals/{id}/reject', [\App\Http\Controllers\Api\Admin\ApprovalController::class, 'reject'])->name('approvals.reject');

        Route::get('data-catalog', [\App\Http\Controllers\Api\Admin\AdminDataCatalogController::class, 'index'])->name('data-catalog.index');
        Route::get('data-viewer/{table}/export', [\App\Http\Controllers\Api\Admin\DatasetViewerController::class, 'export'])->name('data-viewer.export');
        Route::post('data-viewer/{table}/rows', [\App\Http\Controllers\Api\Admin\DatasetViewerController::class, 'storeRow'])->name('data-viewer.rows.store');
        Route::put('data-viewer/{table}/rows/{rowId}', [\App\Http\Controllers\Api\Admin\DatasetViewerController::class, 'updateRow'])->name('data-viewer.rows.update');
        Route::delete('data-viewer/{table}/rows/{rowId}', [\App\Http\Controllers\Api\Admin\DatasetViewerController::class, 'destroyRow'])->name('data-viewer.rows.destroy');
        Route::get('data-viewer/{table}', [\App\Http\Controllers\Api\Admin\DatasetViewerController::class, 'index'])->name('data-viewer.index');

        Route::get('produksi/overview', [ProduksiAdminController::class, 'overview'])->name('produksi.overview');

        Route::get('dashboard/readiness', [\App\Http\Controllers\Api\Admin\AdminDashboardController::class, 'dataReadiness'])->name('dashboard.readiness');

        Route::get('submissions', [\App\Http\Controllers\Api\Admin\AdminSubmissionController::class, 'index'])->name('submissions.index');
        Route::get('submissions/summary', [\App\Http\Controllers\Api\Admin\AdminSubmissionController::class, 'summary'])->name('submissions.summary');
        Route::get('submissions/{id}', [\App\Http\Controllers\Api\Admin\AdminSubmissionController::class, 'show'])->name('submissions.show');
        Route::get('submissions/{id}/records', [\App\Http\Controllers\Api\Admin\AdminSubmissionController::class, 'records'])->name('submissions.records');

        Route::apiResource('operators', \App\Http\Controllers\Api\Admin\OperatorManagementController::class)->except(['destroy']);
        Route::post('operators/{id}/suspend', [\App\Http\Controllers\Api\Admin\OperatorManagementController::class, 'suspend'])->name('operators.suspend');
        Route::post('operators/{id}/activate', [\App\Http\Controllers\Api\Admin\OperatorManagementController::class, 'activate'])->name('operators.activate');
        Route::post('operators/{id}/reset-password', [\App\Http\Controllers\Api\Admin\OperatorManagementController::class, 'resetPassword'])->name('operators.reset-password');
        Route::post('operators/{id}/reset-2fa', [\App\Http\Controllers\Api\Admin\OperatorManagementController::class, 'reset2fa'])->name('operators.reset-2fa');

        Route::get('audit-logs', [\App\Http\Controllers\Api\Admin\AuditLogController::class, 'index'])->name('audit-logs.index');
        Route::delete('audit-logs', [\App\Http\Controllers\Api\Admin\AuditLogController::class, 'clearAll'])->name('audit-logs.clear-all');
        Route::delete('audit-logs/{auditLog}', [\App\Http\Controllers\Api\Admin\AuditLogController::class, 'destroy'])->name('audit-logs.destroy');
        Route::get('users/lookup', [\App\Http\Controllers\Api\Admin\UserLookupController::class, 'index'])->name('users.lookup');

        Route::get('export/datasets', [\App\Http\Controllers\Api\Admin\ExportController::class, 'getDatasets'])->name('export.datasets');
        Route::get('export/{datasetId}/preview', [\App\Http\Controllers\Api\Admin\ExportController::class, 'preview'])->name('export.preview');
        Route::get('export/{datasetId}', [\App\Http\Controllers\Api\Admin\ExportController::class, 'export'])->name('export.download');

        Route::prefix('gis')->name('gis.')->group(function (): void {
            Route::get('kabupaten', [\App\Http\Controllers\Api\GisController::class, 'kabupaten'])->name('kabupaten');
            Route::get('kecamatan', [\App\Http\Controllers\Api\GisController::class, 'kecamatan'])->name('kecamatan');
            Route::get('desa', [\App\Http\Controllers\Api\GisController::class, 'desa'])->name('desa');
            Route::get('search', [\App\Http\Controllers\Api\GisController::class, 'search'])->name('search');
        });
    });
});
