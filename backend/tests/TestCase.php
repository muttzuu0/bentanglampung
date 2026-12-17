<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Daftar nama database aktif/sistem yang dilarang keras disentuh oleh PHPUnit.
     *
     * @var list<string>
     */
    private const FORBIDDEN_DATABASES = [
        'bentang_lampung',
        'bentang_lampung_prod',
        'bentang_lampung_production',
        'postgres',
        'template0',
        'template1',
    ];

    /**
     * Daftar host lokal/CI default yang diizinkan untuk pengujian otomatis.
     * Host tambahan dapat didaftarkan melalui env TESTING_ALLOWED_DB_HOSTS (dipisah koma).
     *
     * @var list<string>
     */
    private const DEFAULT_ALLOWED_HOSTS = [
        '127.0.0.1',
        'localhost',
        '::1',
        'postgres',
        'db',
    ];

    /**
     * Jalankan fail-safe tepat setelah aplikasi di-boot dan SEBELUM trait database
     * (seperti RefreshDatabase/DatabaseTransactions) menyentuh database.
     */
    protected function refreshApplication()
    {
        parent::refreshApplication();

        $this->assertSafeTestingDatabase();
    }

    protected function setUp(): void
    {
        parent::setUp();

        if ($this->app !== null) {
            $this->assertSafeTestingDatabase();
        }
    }

    /**
     * Memastikan PHPUnit hanya dapat berjalan pada environment testing
     * dan koneksi database khusus testing (PostgreSQL/PostGIS terisolasi).
     */
    protected function assertSafeTestingDatabase(): void
    {
        $appEnv = strtolower((string) config('app.env', ''));
        if (!$this->app->environment('testing') || $appEnv !== 'testing') {
            throw new RuntimeException(
                "Fail-safe testing aktif: APP_ENV harus bernilai 'testing' (terdeteksi: '{$appEnv}'). Pengujian dibatalkan."
            );
        }

        $defaultConnection = (string) config('database.default', '');
        $connections = config('database.connections', []);

        if ($defaultConnection === '' || !is_array($connections[$defaultConnection] ?? null)) {
            throw new RuntimeException(
                "Fail-safe testing aktif: konfigurasi koneksi database default '{$defaultConnection}' tidak valid."
            );
        }

        $activeEnvDatabase = $this->readActiveEnvDatabaseName();

        $this->validateTestingConnection($defaultConnection, $connections[$defaultConnection], $activeEnvDatabase, true);

        // Pastikan tidak ada koneksi PostgreSQL tambahan (mis. pgsql_prod) yang mengarah ke database aktif/produksi.
        foreach ($connections as $name => $connectionConfig) {
            if ($name === $defaultConnection || !is_array($connectionConfig)) {
                continue;
            }

            if (($connectionConfig['driver'] ?? null) === 'pgsql' && !empty($connectionConfig['database'])) {
                $this->validateTestingConnection((string) $name, $connectionConfig, $activeEnvDatabase, false);
            }
        }
    }

    /**
     * @param  array<string, mixed>  $connectionConfig
     */
    private function validateTestingConnection(
        string $connectionName,
        array $connectionConfig,
        ?string $activeEnvDatabase,
        bool $isDefault
    ): void {
        $driver = strtolower((string) ($connectionConfig['driver'] ?? ''));

        if ($driver === 'sqlite') {
            if ((string) ($connectionConfig['database'] ?? '') !== ':memory:') {
                throw new RuntimeException(
                    "Fail-safe testing aktif: koneksi sqlite '{$connectionName}' hanya diizinkan memakai ':memory:'."
                );
            }

            return;
        }

        if ($isDefault && $driver !== 'pgsql') {
            throw new RuntimeException(
                "Fail-safe testing aktif: driver koneksi default harus 'pgsql' agar kompatibel dengan skema PostgreSQL/PostGIS Bentang Lampung (terdeteksi: '{$driver}')."
            );
        }

        if ($driver !== 'pgsql') {
            return;
        }

        $host = strtolower(trim((string) ($connectionConfig['host'] ?? '')));
        $database = trim((string) ($connectionConfig['database'] ?? ''));
        $username = trim((string) ($connectionConfig['username'] ?? ''));
        $password = (string) ($connectionConfig['password'] ?? '');
        $url = trim((string) ($connectionConfig['url'] ?? ''));

        if ($url !== '') {
            $parsed = parse_url($url);
            if ($parsed === false) {
                throw new RuntimeException(
                    "Fail-safe testing aktif: DB_URL pada koneksi '{$connectionName}' tidak dapat diparsing."
                );
            }

            if (!empty($parsed['host'])) {
                $host = strtolower(trim((string) $parsed['host']));
            }

            if (!empty($parsed['path'])) {
                $database = trim(ltrim((string) $parsed['path'], '/'));
            }
        }

        $allowedHosts = self::DEFAULT_ALLOWED_HOSTS;
        $extraHosts = trim((string) env('TESTING_ALLOWED_DB_HOSTS', ''));
        if ($extraHosts !== '') {
            foreach (explode(',', $extraHosts) as $extraHost) {
                $normalized = strtolower(trim($extraHost));
                if ($normalized !== '') {
                    $allowedHosts[] = $normalized;
                }
            }
        }

        if ($host === '' || !in_array($host, $allowedHosts, true)) {
            throw new RuntimeException(
                "Fail-safe testing aktif: host database '{$host}' pada koneksi '{$connectionName}' tidak termasuk host testing yang diizinkan."
            );
        }

        $normalizedDb = strtolower($database);

        if ($normalizedDb === '') {
            throw new RuntimeException(
                "Fail-safe testing aktif: nama database pada koneksi '{$connectionName}' tidak boleh kosong."
            );
        }

        if (in_array($normalizedDb, self::FORBIDDEN_DATABASES, true)) {
            throw new RuntimeException(
                "Fail-safe testing aktif: pengujian dilarang berjalan pada database aktif/sistem '{$database}' (koneksi: '{$connectionName}')."
            );
        }

        if ($activeEnvDatabase !== null && $normalizedDb === strtolower($activeEnvDatabase)) {
            throw new RuntimeException(
                "Fail-safe testing aktif: database testing '{$database}' sama dengan DB_DATABASE pada backend/.env aktif. Gunakan database khusus testing (mis. bentang_test)."
            );
        }

        if (!str_contains($normalizedDb, 'test')) {
            throw new RuntimeException(
                "Fail-safe testing aktif: nama database testing '{$database}' pada koneksi '{$connectionName}' harus mengandung kata 'test' (mis. bentang_test)."
            );
        }

        if ($isDefault) {
            if ($username === '') {
                throw new RuntimeException(
                    "Fail-safe testing aktif: DB_USERNAME untuk koneksi testing '{$connectionName}' wajib diisi melalui backend/.env.testing atau OS environment."
                );
            }

            $allowEmptyPassword = filter_var(
                env('TESTING_ALLOW_EMPTY_DB_PASSWORD', false),
                FILTER_VALIDATE_BOOLEAN
            );

            if ($password === '' && !$allowEmptyPassword) {
                throw new RuntimeException(
                    "Fail-safe testing aktif: DB_PASSWORD untuk koneksi testing '{$connectionName}' belum dikonfigurasi. "
                    . 'Isi DB_PASSWORD di backend/.env.testing (lihat backend/.env.testing.example) atau OS environment.'
                );
            }
        }
    }

    /**
     * Membaca nilai DB_DATABASE dari backend/.env secara read-only untuk memastikan
     * database testing tidak pernah identik dengan database aplikasi aktif.
     */
    private function readActiveEnvDatabaseName(): ?string
    {
        $envPath = base_path('.env');
        if (!is_file($envPath) || !is_readable($envPath)) {
            return null;
        }

        $lines = @file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if (!is_array($lines)) {
            return null;
        }

        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                continue;
            }

            if (preg_match('/^DB_DATABASE\s*=\s*(.+)$/', $trimmed, $matches) === 1) {
                $value = trim($matches[1]);
                $value = trim($value, "\"'");

                return $value !== '' ? $value : null;
            }
        }

        return null;
    }
}
