-- ============================================================================
-- BENTANG Lampung — 01: Pembuatan Role Non-Superuser & Isolasi Database
-- Jalankan sebagai role administrasi `postgres` pada database `postgres`.
--
-- KEAMANAN PASSWORD:
-- Skrip ini SENGAJA tidak mencantumkan password plaintext.
-- Setelah menjalankan skrip ini, set password unik & kuat secara interaktif
-- di psql menggunakan:
--   \password bentang_app
--   \password bentang_etl
--   \password bentang_test_user
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bentang_app') THEN
        CREATE ROLE bentang_app WITH
            LOGIN
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOREPLICATION
            NOINHERIT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bentang_etl') THEN
        CREATE ROLE bentang_etl WITH
            LOGIN
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOREPLICATION
            NOINHERIT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bentang_test_user') THEN
        CREATE ROLE bentang_test_user WITH
            LOGIN
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOREPLICATION
            NOINHERIT;
    END IF;
END $$;

-- Isolasi CONNECT pada database Bentang Lampung (utama & testing)
REVOKE CONNECT, TEMPORARY ON DATABASE bentang_lampung FROM PUBLIC;
REVOKE CONNECT, TEMPORARY ON DATABASE bentang_test    FROM PUBLIC;

GRANT CONNECT, TEMPORARY ON DATABASE bentang_lampung TO bentang_app;
GRANT CONNECT, TEMPORARY ON DATABASE bentang_lampung TO bentang_etl;
GRANT CONNECT, TEMPORARY ON DATABASE bentang_test    TO bentang_test_user;

-- Jadikan bentang_test_user pemilik bentang_test agar RefreshDatabase & DDL testing
-- berjalan penuh tanpa SUPERUSER.
ALTER DATABASE bentang_test OWNER TO bentang_test_user;

-- ============================================================================
-- [OPSIONAL — HANYA SETELAH EVALUASI & PERSETUJUAN DBA]
-- Jika pada server PostgreSQL terdapat database lain dan Anda ingin memblokir
-- role baru dari database lain tersebut, cabut default CONNECT milik PUBLIC
-- secara selektif (superuser `postgres` tetap memiliki akses penuh):
--
-- REVOKE CONNECT, TEMPORARY ON DATABASE postgres FROM PUBLIC;
-- REVOKE CONNECT, TEMPORARY ON DATABASE <nama_db_lain> FROM PUBLIC;
-- ============================================================================

