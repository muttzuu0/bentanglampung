<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Response;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class GisController extends Controller
{
public function kabupaten(Request $request): Response
    {
        $collection = Cache::remember('gis:clean:kabupaten:v1', 3600, function () {
            $subquery = DB::table('gis_kabupaten_clean as w')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    COALESCE(ST_Y(ST_PointOnSurface(w.geometry)), w.latitude) as latitude,
                    COALESCE(ST_X(ST_PointOnSurface(w.geometry)), w.longitude) as longitude,
                    'kabupaten' as ref_level,
                    w.id as bentang_id,
                    w.kode as bentang_kode,
                    w.nama as bentang_nama,
                    ST_RemoveRepeatedPoints(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3))) as geom
                ")
                ->where('w.kode', 'like', '18%')
                ->whereNotNull('w.geometry');

            $result = DB::query()->fromSub($subquery, 'features')
                ->selectRaw("
                    json_build_object(
                        'type', 'FeatureCollection',
                        'features', COALESCE(json_agg(
                            json_build_object(
                                'type', 'Feature',
                                'id', features.ref_kode,
                                'geometry', ST_AsGeoJSON(features.geom)::json,
                                'properties', json_build_object(
                                    'latitude', features.latitude,
                                    'longitude', features.longitude,
                                    'reference', json_build_object(
                                        'kode', features.ref_kode,
                                        'nama', features.ref_nama,
                                        'level', features.ref_level
                                    ),
                                    'hierarchy', json_build_object(
                                        'kode_kabupaten', features.ref_kode,
                                        'nama_kabupaten', features.ref_nama,
                                        'kode_kecamatan', null,
                                        'nama_kecamatan', null
                                    ),
                                    'bentang', json_build_object(
                                        'matched', features.bentang_id IS NOT NULL,
                                        'id', features.bentang_id,
                                        'kode', features.bentang_kode,
                                        'nama', features.bentang_nama,
                                        'status', null
                                    )
                                )
                            )
                        ), '[]'::json)
                    ) as collection
                ")->first();

            return $result->collection ?? '{"type":"FeatureCollection","features":[]}';
        });

        return response($collection, 200)
            ->header('Content-Type', 'application/json')
            ->header('Cache-Control', 'public, max-age=3600');
    }

    public function provinsi(Request $request): Response
    {
        $collection = Cache::remember('gis:clean:provinsi:v1', 3600, function () {
            $subquery = DB::table('gis_provinsi_clean as w')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    COALESCE(ST_Y(ST_PointOnSurface(w.geometry)), w.latitude) as latitude,
                    COALESCE(ST_X(ST_PointOnSurface(w.geometry)), w.longitude) as longitude,
                    'provinsi' as ref_level,
                    w.id as bentang_id,
                    w.kode as bentang_kode,
                    w.nama as bentang_nama,
                    ST_RemoveRepeatedPoints(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3))) as geom
                ")
                ->whereNotNull('w.geometry');

            $result = DB::query()->fromSub($subquery, 'features')
                ->selectRaw("
                    json_build_object(
                        'type', 'FeatureCollection',
                        'features', COALESCE(json_agg(
                            json_build_object(
                                'type', 'Feature',
                                'id', features.ref_kode,
                                'geometry', ST_AsGeoJSON(features.geom)::json,
                                'properties', json_build_object(
                                    'latitude', features.latitude,
                                    'longitude', features.longitude,
                                    'reference', json_build_object(
                                        'kode', features.ref_kode,
                                        'nama', features.ref_nama,
                                        'level', features.ref_level
                                    ),
                                    'hierarchy', json_build_object(
                                        'kode_kabupaten', null,
                                        'nama_kabupaten', null,
                                        'kode_kecamatan', null,
                                        'nama_kecamatan', null
                                    ),
                                    'bentang', json_build_object(
                                        'matched', features.bentang_id IS NOT NULL,
                                        'id', features.bentang_id,
                                        'kode', features.bentang_kode,
                                        'nama', features.bentang_nama,
                                        'status', null
                                    )
                                )
                            )
                        ), '[]'::json)
                    ) as collection
                ")->first();

            return $result->collection ?? '{"type":"FeatureCollection","features":[]}';
        });

        return response($collection, 200)
            ->header('Content-Type', 'application/json')
            ->header('Cache-Control', 'public, max-age=3600');
    }

    public function kecamatan(Request $request): Response
    {
        $kodeKab = $request->input('kode_kabupaten', 'all');
        $cacheKey = 'gis:clean:kecamatan:v2:' . ($kodeKab ?: 'all');

        $collection = Cache::remember($cacheKey, 3600, function () use ($request) {
            $subquery = DB::table('gis_kecamatan_clean as w')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    ST_Y(ST_PointOnSurface(w.geometry)) as latitude,
                    ST_X(ST_PointOnSurface(w.geometry)) as longitude,
                    'kecamatan' as ref_level,
                    w.id as bentang_id,
                    w.kode as bentang_kode,
                    w.nama as bentang_nama,
                    w.kabupaten_kode as ref_kab_kode,
                    w.kabupaten_nama as ref_kab_nama,
                    ST_RemoveRepeatedPoints(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3))) as geom
                ")
                ->whereNotNull('w.geometry');

            if ($request->filled('kode_kabupaten')) {
                $subquery->where('w.kabupaten_kode', $request->input('kode_kabupaten'));
            }

            $result = DB::query()->fromSub($subquery, 'features')
                ->selectRaw("
                    json_build_object(
                        'type', 'FeatureCollection',
                        'features', COALESCE(json_agg(
                            json_build_object(
                                'type', 'Feature',
                                'id', features.ref_kode,
                                'geometry', ST_AsGeoJSON(features.geom)::json,
                                'properties', json_build_object(
                                    'latitude', features.latitude,
                                    'longitude', features.longitude,
                                    'reference', json_build_object(
                                        'kode', features.ref_kode,
                                        'nama', features.ref_nama,
                                        'level', features.ref_level
                                    ),
                                    'hierarchy', json_build_object(
                                        'kode_kabupaten', features.ref_kab_kode,
                                        'nama_kabupaten', features.ref_kab_nama,
                                        'kode_kecamatan', features.ref_kode,
                                        'nama_kecamatan', features.ref_nama
                                    ),
                                    'bentang', json_build_object(
                                        'matched', features.bentang_id IS NOT NULL,
                                        'id', features.bentang_id,
                                        'kode', features.bentang_kode,
                                        'nama', features.bentang_nama,
                                        'status', null
                                    )
                                )
                            )
                        ), '[]'::json)
                    ) as collection
                ")->first();

            return $result->collection ?? '{"type":"FeatureCollection","features":[]}';
        });

        return response($collection, 200)
            ->header('Content-Type', 'application/json')
            ->header('Cache-Control', 'public, max-age=3600');
    }

    public function desa(Request $request): Response
    {
        $kodeKec = $request->input('kode_kecamatan', '');
        $kodeKab = $request->input('kode_kabupaten', '');
        $cacheKey = 'gis:clean:desa:v1:' . ($kodeKec ?: 'all') . ':' . ($kodeKab ?: 'all');

        $collection = Cache::remember($cacheKey, 3600, function () use ($request) {
            $subquery = DB::table('gis_desa_clean as w')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    COALESCE(ST_Y(ST_PointOnSurface(w.geometry)), w.latitude) as latitude,
                    COALESCE(ST_X(ST_PointOnSurface(w.geometry)), w.longitude) as longitude,
                    'desa' as ref_level,
                    w.id as bentang_id,
                    w.kode as bentang_kode,
                    w.nama as bentang_nama,
                    w.kabupaten_kode as ref_kab_kode,
                    w.kabupaten_nama as ref_kab_nama,
                    w.kecamatan_kode as ref_kec_kode,
                    w.kecamatan_nama as ref_kec_nama,
                    ST_RemoveRepeatedPoints(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3))) as geom
                ")
                ->whereNotNull('w.geometry');

            if ($request->filled('kode_kecamatan')) {
                $subquery->where('w.kecamatan_kode', $request->input('kode_kecamatan'));
            }

            if ($request->filled('kode_kabupaten')) {
                $subquery->where('w.kabupaten_kode', $request->input('kode_kabupaten'));
            }

            $result = DB::query()->fromSub($subquery, 'features')
                ->selectRaw("
                json_build_object(
                    'type', 'FeatureCollection',
                    'features', COALESCE(json_agg(
                        json_build_object(
                            'type', 'Feature',
                            'id', features.ref_kode,
                            'geometry', ST_AsGeoJSON(features.geom)::json,
                            'properties', json_build_object(
                                'latitude', features.latitude,
                                'longitude', features.longitude,
                                'reference', json_build_object(
                                    'kode', features.ref_kode,
                                    'nama', features.ref_nama,
                                    'level', features.ref_level
                                ),
                                'hierarchy', json_build_object(
                                    'kode_kabupaten', features.ref_kab_kode,
                                    'nama_kabupaten', features.ref_kab_nama,
                                    'kode_kecamatan', features.ref_kec_kode,
                                    'nama_kecamatan', features.ref_kec_nama
                                ),
                                'bentang', json_build_object(
                                    'matched', features.bentang_id IS NOT NULL,
                                    'id', features.bentang_id,
                                    'kode', features.bentang_kode,
                                    'nama', features.bentang_nama,
                                    'status', 'active'
                                )
                            )
                        )
                    ), '[]'::json)
                ) as collection
            ")->first();

            return $result->collection ?? '{"type":"FeatureCollection","features":[]}';
        });

        return response($collection, 200)
            ->header('Content-Type', 'application/json')
            ->header('Cache-Control', 'public, max-age=3600');
    }

    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('q', ''));
        if (strlen($q) < 2) {
            return response()->json([]);
        }

        $term = '%' . strtolower($q) . '%';

        $kabupatens = DB::table('gis_kabupaten_clean as w')
            ->where(function($query) use ($term) {
                $query->whereRaw('LOWER(w.nama) LIKE ?', [$term])
                      ->orWhereRaw('LOWER(w.kode) LIKE ?', [$term]);
            })
            ->limit(10)
            ->select(
                'w.kode',
                'w.nama',
                DB::raw("CASE WHEN w.geometry IS NOT NULL THEN ST_AsGeoJSON(ST_PointOnSurface(w.geometry)) ELSE NULL END as geom_json")
            )
            ->get()
            ->map(function ($k) {
                return [
                    'type' => 'Feature',
                    'id' => 'kab-' . $k->kode,
                    'geometry' => $k->geom_json ? json_decode($k->geom_json) : null,
                    'properties' => [
                        'reference' => ['kode' => $k->kode, 'nama' => $k->nama, 'level' => 'kabupaten'],
                        'hierarchy' => ['kode_kabupaten' => $k->kode, 'nama_kabupaten' => $k->nama, 'kode_kecamatan' => null, 'nama_kecamatan' => null],
                        'bentang' => ['matched' => true, 'kode' => $k->kode, 'nama' => $k->nama]
                    ]
                ];
            });

        $kecamatans = DB::table('gis_kecamatan_clean as w')
            ->leftJoin('gis_kabupaten_clean as p', 'w.kabupaten_id', '=', 'p.id')
            ->where(function($query) use ($term) {
                $query->whereRaw('LOWER(w.nama) LIKE ?', [$term])
                      ->orWhereRaw('LOWER(w.kode) LIKE ?', [$term]);
            })
            ->limit(10)
            ->select(
                'w.kode',
                'w.nama',
                DB::raw("COALESCE(w.kabupaten_kode, p.kode) as kab_kode"),
                DB::raw("COALESCE(w.kabupaten_nama, p.nama) as kab_nama"),
                DB::raw("CASE WHEN w.geometry IS NOT NULL THEN ST_AsGeoJSON(ST_PointOnSurface(w.geometry)) ELSE NULL END as geom_json")
            )
            ->get()
            ->map(function ($k) {
                return [
                    'type' => 'Feature',
                    'id' => 'kec-' . $k->kode,
                    'geometry' => $k->geom_json ? json_decode($k->geom_json) : null,
                    'properties' => [
                        'reference' => ['kode' => $k->kode, 'nama' => $k->nama, 'level' => 'kecamatan'],
                        'hierarchy' => ['kode_kabupaten' => $k->kab_kode, 'nama_kabupaten' => $k->kab_nama, 'kode_kecamatan' => $k->kode, 'nama_kecamatan' => $k->nama],
                        'bentang' => ['matched' => true]
                    ]
                ];
            });

        $desas = DB::table('gis_desa_clean as w')
            ->leftJoin('gis_kecamatan_clean as pkec', 'w.kecamatan_id', '=', 'pkec.id')
            ->leftJoin('gis_kabupaten_clean as pkab', 'w.kabupaten_id', '=', 'pkab.id')
            ->where(function($query) use ($term) {
                $query->whereRaw('LOWER(w.nama) LIKE ?', [$term])
                      ->orWhereRaw('LOWER(w.kode) LIKE ?', [$term]);
            })
            ->limit(20)
            ->select(
                'w.kode',
                'w.nama',
                DB::raw("COALESCE(w.kecamatan_kode, pkec.kode) as kec_kode"),
                DB::raw("COALESCE(w.kecamatan_nama, pkec.nama) as kec_nama"),
                DB::raw("COALESCE(w.kabupaten_kode, pkab.kode) as kab_kode"),
                DB::raw("COALESCE(w.kabupaten_nama, pkab.nama) as kab_nama"),
                DB::raw("CASE WHEN w.geometry IS NOT NULL THEN ST_AsGeoJSON(ST_PointOnSurface(w.geometry)) ELSE NULL END as geom_json")
            )
            ->get()
            ->map(function ($k) {
                return [
                    'type' => 'Feature',
                    'id' => 'desa-' . $k->kode,
                    'geometry' => $k->geom_json ? json_decode($k->geom_json) : null,
                    'properties' => [
                        'reference' => ['kode' => $k->kode, 'nama' => $k->nama, 'level' => 'desa'],
                        'hierarchy' => ['kode_kabupaten' => $k->kab_kode, 'nama_kabupaten' => $k->kab_nama, 'kode_kecamatan' => $k->kec_kode, 'nama_kecamatan' => $k->kec_nama],
                        'bentang' => ['matched' => true]
                    ]
                ];
            });

        $results = $kabupatens->concat($kecamatans)->concat($desas)->values()->all();

        return response()->json($results, 200)
            ->header('Cache-Control', 'public, max-age=60');
    }

    public function datasets()
    {
        $registries = \Illuminate\Support\Facades\DB::table('system.dataset_registries')
            ->where('is_public', true)
            ->where('is_active', true)
            ->where('dataset_type', '!=', 'master')
            ->orderBy('id')
            ->get();

        $datasets = [];
        $skipCols = ['id','provinsi','kabupaten_kota','kecamatan','status','kode_pum','desa_id','desa_kelurahan','tanggal','created_at','updated_at','dasar_hukum','source_file','source_row_index','ingestion_run_id'];

        foreach ($registries as $r) {
            $indicators = json_decode($r->indicator_definitions ?? '[]', true) ?: [];
            $metrics = array_map(static fn (array $indicator): array => [
                'id' => $indicator['indicator_key'] ?? '',
                'label' => $indicator['label'] ?? '',
                'unit' => $indicator['unit'] ?? null,
                'data_type' => $indicator['data_type'] ?? null,
                'aggregation' => $indicator['aggregation'] ?? null,
                'indicator_origin' => $indicator['indicator_origin'] ?? 'source',
            ], $indicators);

            $datasets[] = [
                'id' => $r->dataset_key,
                'label' => $r->display_name,
                'kategori' => $r->category,
                'type' => $r->dataset_type,
                'endpoint' => '/public/canonical/webgis/layer',
                'temporalField' => $r->temporal_field,
                'flatMetrics' => $metrics,
            ];
        }

        return response()->json($datasets, 200)
            ->header('Cache-Control', 'public, max-age=3600');
    }

    public function tematik(Request $request, string $dataset)
    {
        $registry = \Illuminate\Support\Facades\DB::table('system.dataset_registries')
            ->where('dataset_key', $dataset)
            ->orWhere('table_name', $dataset)
            ->first();

        if (!$registry) {
            return response()->json(['error' => 'Dataset not found'], 404);
        }

        $includeGeom = $request->input('include_geom', 'true') !== 'false';

        if ($level === 'kabupaten') {
            $geomQuery = DB::table('master_data.kabupaten as w')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    w.latitude as latitude,
                    w.longitude as longitude,
                    'kabupaten' as ref_level,
                    w.kode as ref_kab_kode,
                    w.nama as ref_kab_nama,
                    null as ref_kec_kode,
                    null as ref_kec_nama
                ")
                ->where('w.kode', 'like', '18%');
            $geomQuery->addSelect(DB::raw($includeGeom
                ? "ST_AsGeoJSON(ST_RemoveRepeatedPoints(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3)))) as geom_json"
                : "NULL as geom_json"));
        } elseif ($level === 'kecamatan') {
            $geomQuery = DB::table('master_data.kecamatan as w')
                ->leftJoin('master_data.kabupaten as pkab', 'w.kabupaten_id', '=', 'pkab.id')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    w.latitude as latitude,
                    w.longitude as longitude,
                    'kecamatan' as ref_level,
                    pkab.kode as ref_kab_kode,
                    pkab.nama as ref_kab_nama,
                    w.kode as ref_kec_kode,
                    w.nama as ref_kec_nama
                ")
                ->whereNotNull('w.geometry');
            $geomQuery->addSelect(DB::raw($includeGeom
                ? "ST_AsGeoJSON(ST_RemoveRepeatedPoints(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3)))) as geom_json"
                : "NULL as geom_json"));
            if ($kode_kabupaten) {
                $geomQuery->where('pkab.kode', $kode_kabupaten);
            }
        } elseif ($level === 'provinsi') {
             $geomQuery = DB::table('master_data.provinsi as w')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    w.latitude as latitude,
                    w.longitude as longitude,
                    'provinsi' as ref_level,
                    null as ref_kab_kode,
                    null as ref_kab_nama,
                    null as ref_kec_kode,
                    null as ref_kec_nama
                ");

            if ($includeGeom) {
                $geomQuery->addSelect(DB::raw("ST_AsGeoJSON(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3))) as geom_json"));
            } else {
                $geomQuery->addSelect(DB::raw("NULL as geom_json"));
            }
        } else {
             $geomQuery = DB::table('master_data.desa as w')
                ->selectRaw("
                    w.kode as ref_kode,
                    w.nama as ref_nama,
                    w.latitude as latitude,
                    w.longitude as longitude,
                    'desa' as ref_level,
                    pkab.kode as ref_kab_kode,
                    pkab.nama as ref_kab_nama,
                    pkec.kode as ref_kec_kode,
                    pkec.nama as ref_kec_nama
                ")
                ->leftJoin('master_data.kecamatan as pkec', 'w.kecamatan_id', '=', 'pkec.id')
                ->leftJoin('master_data.kabupaten as pkab', 'pkec.kabupaten_id', '=', 'pkab.id');

            if ($includeGeom) {
                $geomQuery->addSelect(DB::raw("ST_AsGeoJSON(ST_Multi(ST_CollectionExtract(ST_MakeValid(w.geometry), 3))) as geom_json"));
            } else {
                $geomQuery->addSelect(DB::raw("NULL as geom_json"));
            }

            if ($kode_kecamatan) {
                $geomQuery->where('pkec.kode', $kode_kecamatan);
            }
            if ($kode_kabupaten) {
                $geomQuery->where('pkab.kode', $kode_kabupaten);
            }
            if ($kode_desa) {
                $geomQuery->where('w.kode', $kode_desa);
            }
        }

        $geometries = $geomQuery->get();
        if ($geometries->isEmpty()) {
            return response()->json(['type' => 'FeatureCollection', 'features' => []]);
        }

        $tableName = str_contains($registry->table_name, '.') ? $registry->table_name : 'operasional.' . $registry->table_name;
        $tableColumns = \Illuminate\Support\Facades\Schema::getColumnListing($tableName);
        $dimensionCandidates = [
            'mata_pencaharian', 'kategori', 'tingkat_pendidikan', 'tenaga_medis',
            'prasarana', 'jenis_sumber_air_bersih', 'jenis_pemilu', 'komoditas',
            'jenis_sekolah', 'jenis_pariwisata', 'jenis_tanaman', 'jenis_lembaga',
        ];
        $dimensionField = collect($dimensionCandidates)->first(fn (string $field) => in_array($field, $tableColumns, true));
        $indicatorColumnAliases = [
            'sumur_resapan' => 'sumur_resapan_air', 'jalan_baik' => 'baik_km', 'jalan_rusak' => 'rusak_km',
            'jalan_total' => 'jumlah_km', 'irigasi_primer' => 'irigasi_primer_m', 'irigasi_sekunder' => 'irigasi_skunder_m',
            'irigasi_tersier' => 'irigasi_tersier_m', 'pln' => 'pln_kk', 'solar' => 'diesel_umum_kk',
            'tanah_sawah' => 'tanah_sawah_ha', 'tanah_kering' => 'tanah_kering_ha', 'tanah_basah' => 'tanah_basah_ha',
            'tanah_perkebunan' => 'tanah_perkebunan_ha', 'fasilitas_umum' => 'fasilitas_umum_ha',
            'tanah_hutan' => 'tanah_hutan_ha', 'total_luas' => 'total_luas_ha', 'milik_negara' => 'milik_negara_ha',
            'milik_adat' => 'milik_adat_ha', 'perhutani' => 'perhutani_ha', 'milik_masyarakat' => 'milik_masyarakat_ha',
            'luas_hutan' => 'luas_hutan_ha', 'balai_desa' => 'balai_desa', 'komputer' => 'komputer',
            'kendaraan_dinas' => 'kendaraan_dinas', 'jumlah_sekolah' => 'jumlah_sekolah',
            'sumur_pompa' => 'sumur_pompa', 'sumur_gali' => 'sumur_gali', 'hidran_umum' => 'hidran_umum',
            'tangki_air' => 'tangki_air_bersih', 'pendapatan_asli' => 'pendapatan_asli',
            'produksi' => 'produksi_ton', 'jumlah_ternak' => 'jumlah_ternak',
            'anggota_hansip' => 'anggota_hansip', 'anggota_satgas' => 'anggota_satgas',
            'pos_kamling' => 'pos_kamling', 'kejadian_kriminal' => 'kejadian_kriminal',
            'bencana_alam' => 'bencana_alam', 'linmas' => 'linmas',
            'kepala_desa' => 'kepala_desa', 'sekretaris_desa' => 'sekretaris_desa',
            'kaur_pemerintahan' => 'kaur_pemerintahan', 'kaur_pembangunan' => 'kaur_pembangunan',
            'kaur_keuangan' => 'kaur_keuangan',
        ];
        $selectedColumn = in_array($indicator, $tableColumns, true)
            ? $indicator
            : ($indicatorColumnAliases[$indicator] ?? null);
        $isEav = $dimensionField !== null && $selectedColumn === null;
        $preferredEavValue = match (true) {
            $registry->file_name === 'pendidikan_jenis_sekolah' => 'jumlah_sekolah',
            str_starts_with($registry->file_name, 'ekonomi_peternakan') => 'jumlah_ternak',
            str_starts_with($registry->file_name, 'ekonomi_') => 'produksi_ton',
            $registry->file_name === 'kesehatan_sumber_air_pemanfaat' => 'pemanfaat_kk',
            default => 'jumlah',
        };
        $indicatorAliases = [
            'pertanian' => ['pertanian', 'tani', 'petani', 'perkebunan'],
            'perdagangan' => ['perdagangan', 'dagang', 'pedagang', 'warung', 'toko'],
            'industri' => ['industri', 'pengrajin', 'pabrik'],
            'jasa' => ['jasa', 'guru', 'dokter', 'bidan', 'perawat'],
            'bekerja' => ['bekerja'],
            'menganggur' => ['belum_atau_tidak_bekerja', 'menganggur', 'tidak_bekerja'],
            'sekolah' => ['sekolah'],
            'rumah_tangga' => ['rumah_tangga'],
            'pdam' => ['pdam'], 'sumur_pribadi' => ['sumur_pribadi'], 'sumber_alam' => ['sumber_alam'],
            'puskesmas' => ['puskesmas'], 'klinik' => ['klinik'], 'posyandu' => ['posyandu'], 'apotek' => ['apotek'],
            'dokter' => ['dokter'], 'perawat' => ['perawat'], 'bidan' => ['bidan'], 'gizi' => ['gizi'],
            'paud' => ['paud', 'pendidikan anak usia dini'], 'sd' => ['sd', 'sekolah dasar'],
            'smp' => ['smp', 'sekolah menengah pertama'], 'sma' => ['sma', 'sekolah menengah atas'],
            'smk' => ['smk', 'sekolah menengah kejuruan'], 'padi' => ['padi'], 'jagung' => ['jagung'],
            'kacang' => ['kacang'], 'ubi' => ['ubi'], 'kelapa' => ['kelapa'], 'kopi' => ['kopi'],
            'kakao' => ['kakao'], 'teh' => ['teh'], 'pisang' => ['pisang'], 'mangga' => ['mangga'],
            'jeruk' => ['jeruk'], 'sapi' => ['sapi'], 'ayam' => ['ayam'], 'kambing' => ['kambing'],
            'babi' => ['babi'], 'ikan_air_tawar' => ['air tawar', 'ikan air tawar'], 'ikan_laut' => ['ikan laut'],
            'udang' => ['udang'], 'tidak_sekolah' => ['tidak sekolah'], 'diploma' => ['diploma'],
            's1' => ['s1', 'sarjana'], 's2' => ['s2', 'magister'],
        ];
        $matchesIndicator = static function (?string $rawValue) use ($indicator, $indicatorAliases): bool {
            if ($indicator === '') return true;
            $normalized = Str::snake((string) $rawValue);
            $compactNormalized = str_replace('_', '', $normalized);
            $aliases = $indicatorAliases[$indicator] ?? [$indicator];
            foreach ($aliases as $alias) {
                $compactAlias = str_replace('_', '', Str::snake($alias));
                if ($normalized === $alias || str_contains($normalized, $alias) || $compactNormalized === $compactAlias || str_contains($compactNormalized, $compactAlias)) return true;
            }
            return false;
        };
        $dataRows = DB::table($tableName)
            ->join('master_data.desa as data_desa', 'data_desa.kode', '=', $tableName . '.desa_id')
            ->leftJoin('master_data.kecamatan as data_kec', 'data_desa.kecamatan_id', '=', 'data_kec.id')
            ->leftJoin('master_data.kabupaten as data_kab', 'data_kec.kabupaten_id', '=', 'data_kab.id')
            ->select($tableName . '.*', 'data_desa.kode as desa_kode', 'data_kec.kode as kecamatan_kode', 'data_kab.kode as kabupaten_kode')
            ->get();

        $dataByPum = [];
        $selectedByPum = [];
        $skipCols = ['id','provinsi','kabupaten_kota','kecamatan','status','kode_pum','desa_id','desa_kelurahan','tanggal','tanggal_update','created_at','updated_at','dasar_hukum','source_file','source_row_index','ingestion_run_id','desa_kode','kecamatan_kode','kabupaten_kode'];

        foreach($dataRows as $row) {
                $dimensionValue = $dimensionField ? (string) ($row->{$dimensionField} ?? '') : null;
                $matches = !$isEav || $matchesIndicator($dimensionValue);
                $eavKey = $dimensionValue ? Str::slug($dimensionValue, '_') : null;
                $pum = $level === 'kabupaten' ? $row->kabupaten_kode : ($level === 'kecamatan' ? $row->kecamatan_kode : $row->desa_kode);
                if (!isset($dataByPum[$pum])) $dataByPum[$pum] = [];
                $numericValues = [];

                foreach((array)$row as $col => $val) {
                    if (!in_array($col, $skipCols, true) && $col !== $dimensionField && $val !== null && is_numeric($val)) {
                        $metricKey = $eavKey ? "{$eavKey}_{$col}" : $col;
                        $numericValues[$col] = (float) $val;
                        $dataByPum[$pum][$metricKey] = ($dataByPum[$pum][$metricKey] ?? 0) + $numericValues[$col];
                        if ($eavKey !== null && $selectedColumn === $col) {
                            $dataByPum[$pum][$col] = ($dataByPum[$pum][$col] ?? 0) + $numericValues[$col];
                        }
                    }
                }
                if ($isEav && $matches && $indicator !== '' && $numericValues !== []) {
                    $selectedValue = $numericValues[$preferredEavValue]
                        ?? $numericValues['jumlah']
                        ?? $numericValues[$indicator]
                        ?? reset($numericValues);
                    $selectedByPum[$pum] = ($selectedByPum[$pum] ?? 0) + $selectedValue;
                }
        }

        $features = [];
        foreach($geometries as $g) {
            $props = [
                'latitude' => (float)$g->latitude,
                'longitude' => (float)$g->longitude,
                'reference' => [
                    'kode' => $g->ref_kode,
                    'nama' => $g->ref_nama,
                    'level' => $g->ref_level
                ],
                'hierarchy' => [
                    'kode_kabupaten' => $g->ref_kab_kode,
                    'nama_kabupaten' => $g->ref_kab_nama,
                    'kode_kecamatan' => $g->ref_kec_kode,
                    'nama_kecamatan' => $g->ref_kec_nama
                ]
            ];

            if (isset($dataByPum[$g->ref_kode])) {
                $regionData = $dataByPum[$g->ref_kode];
                $props = array_merge($props, $regionData);
                if ($isEav && $indicator !== '' && !array_key_exists($g->ref_kode, $selectedByPum)) {
                    $fallbackValue = 0;
                    $hasFallback = false;
                    foreach ($regionData as $metricKey => $metricValue) {
                        if (str_ends_with($metricKey, '_jumlah')) {
                            $dimensionValue = substr($metricKey, 0, -strlen('_jumlah'));
                            if ($matchesIndicator($dimensionValue)) {
                                $fallbackValue += (float) $metricValue;
                                $hasFallback = true;
                            }
                        }
                    }
                    if ($hasFallback) {
                        $selectedByPum[$g->ref_kode] = $fallbackValue;
                    }
                }
            }
            if ($indicator !== '' && array_key_exists($g->ref_kode, $selectedByPum)) {
                $props[$indicator] = $selectedByPum[$g->ref_kode];
            } elseif ($indicator !== '' && $selectedColumn !== null && isset($dataByPum[$g->ref_kode][$selectedColumn])) {
                $props[$indicator] = $dataByPum[$g->ref_kode][$selectedColumn];
            }

            $features[] = [
                'type' => 'Feature',
                'id' => $g->ref_kode,
                'geometry' => $g->geom_json ? json_decode($g->geom_json) : null,
                'properties' => $props
            ];
        }

        $collection = [
            'type' => 'FeatureCollection',
            'features' => $features
        ];

        return response()->json($collection, 200)
            ->header('Cache-Control', 'public, max-age=360');
    }
}
