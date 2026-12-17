<?php

namespace Tests\Feature\Ingestion;

use Tests\TestCase;
use App\Services\Ingestion\GeographyResolver;
use Illuminate\Support\Facades\DB;

class GeographyResolutionTest extends TestCase
{
    protected GeographyResolver $resolver;

    protected function setUp(): void
    {
        parent::setUp();

        // Ensure test fixture exists in master_data
        if (DB::table('master_data.desa')->where('kode', '1804042002')->doesntExist()) {
            $provId = (string) \Illuminate\Support\Str::uuid();
            $kabId = (string) \Illuminate\Support\Str::uuid();
            $kecId = (string) \Illuminate\Support\Str::uuid();
            $desaId = (string) \Illuminate\Support\Str::uuid();

            DB::table('master_data.provinsi')->insertOrIgnore([
                'id' => $provId,
                'kode' => '18',
                'nama' => 'LAMPUNG',
                'aktif' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $prov = DB::table('master_data.provinsi')->where('kode', '18')->first();

            DB::table('master_data.kabupaten')->insertOrIgnore([
                'id' => $kabId,
                'provinsi_id' => $prov->id,
                'kode' => '1804',
                'nama' => 'LAMPUNG BARAT',
                'aktif' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $kab = DB::table('master_data.kabupaten')->where('kode', '1804')->first();

            DB::table('master_data.kecamatan')->insertOrIgnore([
                'id' => $kecId,
                'kabupaten_id' => $kab->id,
                'kode' => '180404',
                'nama' => 'BALIK BUKIT',
                'aktif' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $kec = DB::table('master_data.kecamatan')->where('kode', '180404')->first();

            DB::table('master_data.desa')->insertOrIgnore([
                'id' => $desaId,
                'kecamatan_id' => $kec->id,
                'kode' => '1804042002',
                'nama' => 'KUBU PERAHU',
                'aktif' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $this->resolver = new GeographyResolver();
    }

    /**
     * Test exact kode_pum resolution.
     */
    public function test_exact_kode_pum_resolution(): void
    {
        // 1. Valid existing village code
        $sampleDesa = DB::table('master_data.desa')->first();
        $this->assertNotNull($sampleDesa);

        $res = $this->resolver->resolveByKodePum($sampleDesa->kode);
        $this->assertEquals('RESOLVED', $res['status']);
        $this->assertEquals($sampleDesa->kode, $res['resolved_desa_kode']);
        $this->assertNull($res['error_code']);

        // 2. Unmatched village code (10 digits not in DB)
        $resUnmatched = $this->resolver->resolveByKodePum('9999999999');
        $this->assertEquals('UNMATCHED_GEOGRAPHY', $resUnmatched['status']);
        $this->assertNull($resUnmatched['resolved_desa_kode']);
        $this->assertEquals('UNMATCHED_GEOGRAPHY', $resUnmatched['error_code']);

        // 3. Truncated / malformed code (e.g. 2006, less than 6 chars)
        $resTruncated = $this->resolver->resolveByKodePum('2006');
        $this->assertEquals('INVALID_GEOGRAPHY_CODE', $resTruncated['status']);
        $this->assertNull($resTruncated['resolved_desa_kode']);
        $this->assertEquals('INVALID_GEOGRAPHY_CODE', $resTruncated['error_code']);

        // 4. Missing / blank code
        $resBlank = $this->resolver->resolveByKodePum('');
        $this->assertEquals('UNMATCHED_GEOGRAPHY', $resBlank['status']);
        $this->assertEquals('MISSING_REQUIRED_FIELD', $resBlank['error_code']);
    }

    /**
     * Test irrigation exact normalized composite resolution.
     */
    public function test_irrigation_exact_normalized_composite_resolution(): void
    {
        // Get valid composite hierarchy from DB
        $row = DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as k', 'd.kecamatan_id', '=', 'k.id')
            ->join('master_data.kabupaten as b', 'k.kabupaten_id', '=', 'b.id')
            ->select('d.kode as desa_kode', 'd.nama as desa_nama', 'k.nama as kec_nama', 'b.nama as kab_nama')
            ->first();

        $this->assertNotNull($row);

        // Test with administrative prefixes and different casing
        $kabInput = 'KABUPATEN ' . strtolower($row->kab_nama);
        $kecInput = 'Kecamatan ' . strtoupper($row->kec_nama);
        $desaInput = 'DESA ' . $row->desa_nama;

        $res = $this->resolver->resolveByComposite($kabInput, $kecInput, $desaInput);
        $this->assertEquals('RESOLVED', $res['status']);
        $this->assertEquals($row->desa_kode, $res['resolved_desa_kode']);
        $this->assertNull($res['error_code']);

        // Test with non-existent composite
        $resNonExistent = $this->resolver->resolveByComposite('KABUPATEN KHAYALAN', 'KECAMATAN MIMPI', 'DESA ILUSI');
        $this->assertEquals('UNMATCHED_GEOGRAPHY', $resNonExistent['status']);
        $this->assertNull($resNonExistent['resolved_desa_kode']);

        // Test that fuzzy match is NOT used
        // "WAY EMPULAU ULU" vs "WAY EMPULAU" - slight typo should NOT auto-match
        $resTypo = $this->resolver->resolveByComposite($row->kab_nama, $row->kec_nama, $row->desa_nama . ' XYZ_NO_MATCH');
        $this->assertEquals('UNMATCHED_GEOGRAPHY', $resTypo['status']);
    }
}
