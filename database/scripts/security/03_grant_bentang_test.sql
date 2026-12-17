-- ============================================================================
-- BENTANG Lampung — 03: Hak Akses & Ownership pada Database `bentang_test`
-- Jalankan sebagai `postgres` setelah terkoneksi ke database `bentang_test`:
--   \c bentang_test
--   \i D:/bentanglampung/database/scripts/security/03_grant_bentang_test.sql
--
-- Catatan Ownership Tabel & Sequence:
--   PostgreSQL secara otomatis memindahkan ownership sequence yang memiliki
--   relasi `OWNED BY` ketika `ALTER TABLE ... OWNER TO` dijalankan.
--   Blok DO di bawah memindahkan tabel/view terlebih dahulu, lalu sequence
--   standalone (yang belum otomatis berpindah), sambil mengecualikan seluruh
--   objek milik ekstensi (`deptype = 'e'`, seperti `spatial_ref_sys`).
-- ============================================================================

GRANT USAGE, CREATE ON SCHEMA public TO bentang_test_user;

ALTER SCHEMA master_data OWNER TO bentang_test_user;
ALTER SCHEMA operasional OWNER TO bentang_test_user;
ALTER SCHEMA staging     OWNER TO bentang_test_user;
ALTER SCHEMA system      OWNER TO bentang_test_user;

DO $$
DECLARE
    obj RECORD;
BEGIN
    -- 1. Pindahkan tabel, partitioned table, view, dan materialized view non-ekstensi terlebih dahulu
    --    (sequence dengan relasi OWNED BY ikut berpindah otomatis mengikuti tabel pemiliknya)
    FOR obj IN
        SELECT n.nspname AS schema_name, c.relname AS rel_name, c.relkind
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname IN ('public', 'master_data', 'operasional', 'staging', 'system')
          AND c.relkind IN ('r', 'p', 'v', 'm')
          AND NOT EXISTS (
              SELECT 1 FROM pg_depend d
              WHERE d.objid = c.oid AND d.deptype = 'e'
          )
    LOOP
        IF obj.relkind = 'v' THEN
            EXECUTE format('ALTER VIEW %I.%I OWNER TO bentang_test_user', obj.schema_name, obj.rel_name);
        ELSIF obj.relkind = 'm' THEN
            EXECUTE format('ALTER MATERIALIZED VIEW %I.%I OWNER TO bentang_test_user', obj.schema_name, obj.rel_name);
        ELSE
            EXECUTE format('ALTER TABLE %I.%I OWNER TO bentang_test_user', obj.schema_name, obj.rel_name);
        END IF;
    END LOOP;

    -- 2. Pindahkan sequence non-ekstensi yang berdiri sendiri (belum dimiliki bentang_test_user)
    FOR obj IN
        SELECT n.nspname AS schema_name, c.relname AS rel_name
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname IN ('public', 'master_data', 'operasional', 'staging', 'system')
          AND c.relkind = 'S'
          AND pg_get_userbyid(c.relowner) <> 'bentang_test_user'
          AND NOT EXISTS (
              SELECT 1 FROM pg_depend d
              WHERE d.objid = c.oid AND d.deptype = 'e'
          )
    LOOP
        EXECUTE format('ALTER SEQUENCE %I.%I OWNER TO bentang_test_user', obj.schema_name, obj.rel_name);
    END LOOP;
END $$;

GRANT SELECT ON
    public.spatial_ref_sys,
    public.geometry_columns,
    public.geography_columns
TO bentang_test_user;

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
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO bentang_test_user', fn.sig);
    END LOOP;
END $$;

