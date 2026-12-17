<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

class KesejahteraanConstraintTest extends TestCase
{
    use DatabaseTransactions; // Important: use transactions so we don't pollute the dev db

    private function createDesa($suffix = '1')
    {
        $provinsiId = Str::uuid()->toString();
        DB::table('master_data.provinsi')->insert(['id' => $provinsiId, 'kode' => '1'.$suffix, 'nama' => 'Prov '.$suffix]);

        $kabupatenId = Str::uuid()->toString();
        DB::table('master_data.kabupaten')->insert(['id' => $kabupatenId, 'kode' => '2'.$suffix, 'nama' => 'Kab '.$suffix, 'provinsi_id' => $provinsiId]);

        $kecamatanId = Str::uuid()->toString();
        DB::table('master_data.kecamatan')->insert(['id' => $kecamatanId, 'kode' => '3'.$suffix, 'nama' => 'Kec '.$suffix, 'kabupaten_id' => $kabupatenId]);

        $desaId = Str::uuid()->toString();
        DB::table('master_data.desa')->insert(['id' => $desaId, 'kode' => '4'.$suffix, 'nama' => 'Desa '.$suffix, 'kecamatan_id' => $kecamatanId]);

        return $desaId;
    }

    private function createStaging()
    {
        $runId = Str::uuid()->toString();
        DB::table('operasional.etl_run')->insert([
            'id' => $runId,
            'started_at' => Carbon::now(),
            'status' => 'COMPLETED',
            'source_name' => 'test'
        ]);
        
        $id = Str::uuid()->toString();
        DB::table('operasional.etl_staging_raw')->insert([
            'id' => $id,
            'run_id' => $runId,
            'source_file' => 'test.csv',
            'source_row' => 1,
            'raw_data' => '{}',
            'status' => 'MAPPED'
        ]);
        return $id;
    }



    public function test_two_records_with_same_desa_and_tanggal_cannot_coexist()
    {
        $desaId = $this->createDesa('1');
        $tanggal = '2027-01-01';

        $staging1 = $this->createStaging();
        $staging2 = $this->createStaging();

        // Insert first record
        DB::table('operasional.kesejahteraan')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId,
            'tanggal_update' => $tanggal,
            'pra_sejahtera' => 10,
            'staging_raw_id' => $staging1,
        ]);

        $this->expectException(\Illuminate\Database\QueryException::class);
        $this->expectExceptionMessage('unq_kesejahteraan_grain');

        // Insert second record (should fail)
        DB::table('operasional.kesejahteraan')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId,
            'tanggal_update' => $tanggal,
            'pra_sejahtera' => 20,
            'staging_raw_id' => $staging2,
        ]);
    }

    public function test_different_tanggal_is_allowed()
    {
        $desaId = $this->createDesa('2');

        $staging1 = $this->createStaging();
        $staging2 = $this->createStaging();

        DB::table('operasional.kesejahteraan')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId,
            'tanggal_update' => '2027-01-01',
            'pra_sejahtera' => 10,
            'staging_raw_id' => $staging1,
        ]);

        DB::table('operasional.kesejahteraan')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId,
            'tanggal_update' => '2027-01-02',
            'pra_sejahtera' => 20,
            'staging_raw_id' => $staging2,
        ]);

        $this->assertTrue(true); // If we reached here, no exception was thrown
    }

    public function test_different_desa_is_allowed()
    {
        $desaId1 = $this->createDesa('3');
        $desaId2 = $this->createDesa('4');

        $tanggal = '2027-01-01';

        $staging1 = $this->createStaging();
        $staging2 = $this->createStaging();

        DB::table('operasional.kesejahteraan')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId1,
            'tanggal_update' => $tanggal,
            'pra_sejahtera' => 10,
            'staging_raw_id' => $staging1,
        ]);

        DB::table('operasional.kesejahteraan')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId2,
            'tanggal_update' => $tanggal,
            'pra_sejahtera' => 20,
            'staging_raw_id' => $staging2,
        ]);

        $this->assertTrue(true);
    }

    public function test_publisher_can_safely_upsert()
    {
        $desaId = $this->createDesa('5');

        $tanggal = '2027-01-01';
        $stagingId = $this->createStaging();
        $now = Carbon::now();

        // Initial insert via upsert
        DB::table('operasional.kesejahteraan')->upsert([
            [
                'id' => Str::uuid()->toString(),
                'desa_id' => $desaId,
                'tanggal_update' => $tanggal,
                'pra_sejahtera' => 10,
                'staging_raw_id' => $stagingId,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        ], ['desa_id', 'tanggal_update'], ['pra_sejahtera', 'updated_at']);

        // Second upsert should update, not insert
        DB::table('operasional.kesejahteraan')->upsert([
            [
                'id' => Str::uuid()->toString(),
                'desa_id' => $desaId,
                'tanggal_update' => $tanggal,
                'pra_sejahtera' => 20,
                'staging_raw_id' => $stagingId,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        ], ['desa_id', 'tanggal_update'], ['pra_sejahtera', 'updated_at']);

        $record = DB::table('operasional.kesejahteraan')
            ->where('desa_id', $desaId)
            ->where('tanggal_update', $tanggal)
            ->first();

        $this->assertNotNull($record);
        $this->assertEquals(20, $record->pra_sejahtera);
        
        $count = DB::table('operasional.kesejahteraan')
            ->where('desa_id', $desaId)
            ->where('tanggal_update', $tanggal)
            ->count();
            
        $this->assertEquals(1, $count); // Only 1 record should exist
    }

    public function test_statistik_penduduk_behavior_remains_unchanged()
    {
        $desaId = $this->createDesa('6');

        $tanggal = '2027-01-01';

        $staging1 = $this->createStaging();
        $staging2 = $this->createStaging();

        // Insert first record
        DB::table('operasional.statistik_penduduk')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId,
            'tanggal_update' => $tanggal,
            'jumlah_penduduk' => 100,
            'staging_raw_id' => $staging1,
        ]);

        $this->expectException(\Illuminate\Database\QueryException::class);
        $this->expectExceptionMessage('unq_statistik_penduduk_grain');

        // Insert second record (should fail)
        DB::table('operasional.statistik_penduduk')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId,
            'tanggal_update' => $tanggal,
            'jumlah_penduduk' => 200,
            'staging_raw_id' => $staging2,
        ]);
    }
}
