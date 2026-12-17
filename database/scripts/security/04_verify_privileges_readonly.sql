-- ============================================================================
-- BENTANG Lampung — 04: Validasi Metadata Hak Akses (100% READ-ONLY)
-- Jalankan pada `bentang_lampung` (dan `bentang_test`) untuk memverifikasi
-- isolasi role, izin DML, izin TRUNCATE, serta konsistensi ownership sequence
-- TANPA menjalankan TRUNCATE atau operasi destruktif apa pun pada tabel aktif.
-- ============================================================================

-- 1. Verifikasi atribut role (pastikan non-superuser untuk app/etl/test)
SELECT rolname, rolsuper, rolcanlogin, rolcreatedb, rolcreaterole, rolbypassrls
FROM pg_roles
WHERE rolname IN ('postgres', 'bentang_app', 'bentang_etl', 'bentang_test_user')
ORDER BY rolname;

-- 2. Verifikasi isolasi hak CONNECT antar database
SELECT
    r.rolname,
    d.datname,
    has_database_privilege(r.rolname, d.datname, 'CONNECT') AS can_connect,
    has_database_privilege(r.rolname, d.datname, 'CREATE')  AS can_create
FROM pg_roles r
CROSS JOIN pg_database d
WHERE r.rolname IN ('bentang_app', 'bentang_etl', 'bentang_test_user')
  AND d.datname IN ('bentang_lampung', 'bentang_test')
ORDER BY r.rolname, d.datname;

-- 3. Verifikasi hak akses tabel & TRUNCATE pada database saat ini melalui metadata
--    (Harapan di bentang_lampung: bentang_app TRUNCATE=false, master_data INSERT=false;
--     bentang_etl TRUNCATE=true hanya pada public.gis_*)
SELECT
    role_name,
    target_table,
    has_table_privilege(role_name, target_table, 'SELECT')   AS can_select,
    has_table_privilege(role_name, target_table, 'INSERT')   AS can_insert,
    has_table_privilege(role_name, target_table, 'UPDATE')   AS can_update,
    has_table_privilege(role_name, target_table, 'DELETE')   AS can_delete,
    has_table_privilege(role_name, target_table, 'TRUNCATE') AS can_truncate
FROM (VALUES ('bentang_app'), ('bentang_etl')) AS roles(role_name)
CROSS JOIN (VALUES
    ('master_data.desa'),
    ('public.gis_kabupaten_clean'),
    ('public.contact_messages'),
    ('system.users'),
    ('system.audit_logs'),
    ('operasional.sosial_penduduk_kk'),
    ('staging.ingestion_runs')
) AS tbls(target_table)
WHERE to_regclass(target_table) IS NOT NULL
ORDER BY role_name, target_table;

-- 4. Verifikasi konsistensi ownership antara tabel dan sequence (OWNED BY)
SELECT
    ns.nspname || '.' || seq.relname AS sequence_name,
    pg_get_userbyid(seq.relowner)    AS sequence_owner,
    nt.nspname || '.' || tbl.relname AS owned_by_table,
    pg_get_userbyid(tbl.relowner)    AS table_owner,
    (seq.relowner = tbl.relowner)    AS owner_consistent
FROM pg_class seq
JOIN pg_namespace ns ON ns.oid = seq.relnamespace
JOIN pg_depend dep   ON dep.objid = seq.oid AND dep.deptype = 'a'
JOIN pg_class tbl    ON tbl.oid = dep.refobjid
JOIN pg_namespace nt ON nt.oid = tbl.relnamespace
WHERE seq.relkind = 'S'
  AND ns.nspname NOT IN ('pg_catalog', 'information_schema')
ORDER BY owner_consistent ASC, sequence_name;

