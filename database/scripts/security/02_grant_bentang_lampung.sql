-- ============================================================================
-- BENTANG Lampung — 02: Hak Akses Minimum pada Database `bentang_lampung`
-- Jalankan sebagai `postgres` setelah terkoneksi ke database `bentang_lampung`:
--   \c bentang_lampung
--   \i D:/bentanglampung/database/scripts/security/02_grant_bentang_lampung.sql
--
-- Prinsip:
--   - bentang_app: Runtime Laravel (HTTP + Artisan canonical). TANPA DDL, TANPA TRUNCATE.
--   - bentang_etl: Utilitas ETL Python/GIS. Memiliki TRUNCATE hanya pada public.gis_*.
--   - postgres   : Administrasi DBA, CREATE EXTENSION, dan migration DDL.
-- ============================================================================

-- Pastikan PUBLIC tidak memiliki hak CREATE pada schema public
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- ----------------------------------------------------------------------------
-- A. Hak akses `bentang_app` (Runtime Laravel & Artisan Canonical)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public, master_data, operasional, system, staging TO bentang_app;

-- 1. Schema master_data: READ-ONLY
GRANT SELECT ON ALL TABLES IN SCHEMA master_data TO bentang_app;

-- 2. Schema public: granular sesuai bukti source code
GRANT SELECT ON
    public.dataset_registries,
    public.spatial_ref_sys,
    public.geometry_columns,
    public.geography_columns,
    public.gis_provinsi_clean,
    public.gis_kabupaten_clean,
    public.gis_kecamatan_clean,
    public.gis_desa_clean,
    public.gis_clean_provinsi,
    public.gis_clean_kabupaten,
    public.gis_clean_kecamatan,
    public.gis_clean_desa,
    public.gis_display_kecamatan
TO bentang_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.contact_messages,
    public.personal_access_tokens
TO bentang_app;

GRANT USAGE, SELECT ON SEQUENCE
    public.contact_messages_id_seq,
    public.personal_access_tokens_id_seq
TO bentang_app;

-- 3. Schema operasional: DML tanpa TRUNCATE & tanpa DDL
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA operasional TO bentang_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA operasional TO bentang_app;

-- 4. Schema system: granular berdasarkan kebutuhan autentikasi, admin, & publikasi kanonik
GRANT SELECT ON
    system.roles,
    system.permissions,
    system.role_permissions,
    system.dataset_registries,
    system.canonical_publication_runs,
    system.canonical_publication_state,
    system.canonical_fact_index,
    system.canonical_fact_provenance
TO bentang_app;

-- Hak tulis khusus untuk Artisan `bentang:create-admin`, `prodeskel:seed-registry`,
-- dan `data:publish-canonical` (tetap TANPA DELETE/TRUNCATE pada tabel governance)
GRANT INSERT, UPDATE ON
    system.roles,
    system.permissions,
    system.role_permissions,
    system.dataset_registries,
    system.canonical_publication_runs,
    system.canonical_publication_datasets,
    system.canonical_publication_state,
    system.canonical_fact_index,
    system.canonical_fact_provenance
TO bentang_app;

-- Hak DML lengkap untuk tabel operasional auth/admin/submission
GRANT SELECT, INSERT, UPDATE, DELETE ON
    system.users,
    system.user_roles,
    system.login_log,
    system.operator_scopes,
    system.audit_logs,
    system.password_reset_tokens,
    system.trusted_devices,
    system.mfa_challenges,
    system.data_submissions,
    system.data_submission_records,
    system.canonical_publication_datasets
TO bentang_app;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA system TO bentang_app;

-- 5. Schema staging: SELECT, INSERT, UPDATE saja (untuk Artisan `data:ingest-prodeskel` & `data:publish-canonical`)
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA staging TO bentang_app;

-- 6. EXECUTE spesifik hanya untuk fungsi PostGIS & uuid-ossp yang benar-benar dipakai aplikasi
--    (tidak membuka EXECUTE untuk fungsi ekstensi lain seperti dblink)
DO $$
DECLARE
    fn RECORD;
BEGIN
    FOR fn IN
        SELECT p.oid::regprocedure AS sig
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname IN (
              'st_asgeojson', 'st_makevalid', 'st_collectionextract', 'st_multi',
              'st_removerepeatedpoints', 'st_pointonsurface', 'st_x', 'st_y',
              'st_area', 'st_isvalid', 'st_geometrytype', 'st_srid', 'st_astext',
              'postgis_version', 'postgis_full_version', 'uuid_generate_v4',
              'geography'
          )
    LOOP
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO bentang_app', fn.sig);
    END LOOP;
END $$;

-- 7. Default privileges agar tabel/sequence baru dari migrasi (oleh `postgres`) otomatis dapat diakses `bentang_app`
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA master_data
    GRANT SELECT ON TABLES TO bentang_app;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA operasional
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO bentang_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA operasional
    GRANT USAGE, SELECT ON SEQUENCES TO bentang_app;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA system
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO bentang_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA system
    GRANT USAGE, SELECT ON SEQUENCES TO bentang_app;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA staging
    GRANT SELECT, INSERT, UPDATE ON TABLES TO bentang_app;

-- ----------------------------------------------------------------------------
-- B. Hak akses `bentang_etl` (Utilitas ETL & Perbaikan Layer GIS)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public, master_data, system TO bentang_etl;

GRANT SELECT ON ALL TABLES IN SCHEMA master_data TO bentang_etl;

GRANT SELECT, INSERT, UPDATE, TRUNCATE ON
    public.gis_provinsi_clean,
    public.gis_kabupaten_clean,
    public.gis_kecamatan_clean,
    public.gis_desa_clean,
    public.gis_clean_provinsi,
    public.gis_clean_kabupaten,
    public.gis_clean_kecamatan,
    public.gis_clean_desa,
    public.gis_display_kecamatan
TO bentang_etl;

GRANT SELECT, INSERT ON
    system.data_submissions,
    system.data_submission_records
TO bentang_etl;

GRANT SELECT ON
    public.spatial_ref_sys,
    public.geometry_columns,
    public.geography_columns
TO bentang_etl;

-- EXECUTE spesifik fungsi PostGIS yang dipakai oleh skrip ETL/GIS
DO $$
DECLARE
    fn RECORD;
BEGIN
    FOR fn IN
        SELECT p.oid::regprocedure AS sig
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname IN (
              'st_makevalid', 'st_multi', 'st_collectionextract', 'st_buffer',
              'st_snaptogrid', 'st_unaryunion', 'st_union', 'st_collect',
              'st_simplifypreservetopology', 'st_dump', 'st_area',
              'st_numgeometries', 'st_npoints', 'st_pointonsurface',
              'st_x', 'st_y', 'st_asgeojson', 'st_isvalid', 'st_srid'
          )
    LOOP
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO bentang_etl', fn.sig);
    END LOOP;
END $$;

