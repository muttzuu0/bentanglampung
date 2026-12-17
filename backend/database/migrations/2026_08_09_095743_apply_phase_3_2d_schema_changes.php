<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    protected array $existingOperationalTables = [
        'produksi', 'infrastruktur', 'apb_desa', 'fasilitas_kesehatan',
        'statistik_penduduk', 'fasilitas_pendidikan', 'mata_pencaharian',
        'kesejahteraan', 'sanitasi', 'sumber_air', 'tenaga_kerja',
        'tenaga_medis', 'kelembagaan'
    ];

    public function up(): void
    {

        foreach ($this->existingOperationalTables as $tableName) {
            Schema::table('operasional.'.$tableName, function (Blueprint $table) {
                $table->uuid('staging_raw_id')->notNull();
                $table->foreign('staging_raw_id')
                      ->references('id')
                      ->on('operasional.etl_staging_raw')
                      ->onDelete('restrict');
            });
        }

        Schema::create('operasional.pariwisata', function (Blueprint $table) {
            $table->uuid('id')->primary();

            $table->uuid('desa_id');
            $table->foreign('desa_id')
                  ->references('id')
                  ->on('master_data.desa')
                  ->onDelete('restrict');

            $table->string('obyek', 255);
            $table->string('status_aktif', 50)->nullable();
            $table->date('tanggal_update')->nullable();

            $table->uuid('staging_raw_id');
            $table->foreign('staging_raw_id')
                  ->references('id')
                  ->on('operasional.etl_staging_raw')
                  ->onDelete('restrict');

            $table->timestampTz('created_at')->useCurrent();

            $table->unique(['desa_id', 'obyek', 'tanggal_update'], 'unq_pariwisata_natural_key');
        });
    }

    public function down(): void
    {

        Schema::dropIfExists('operasional.pariwisata');

        foreach ($this->existingOperationalTables as $tableName) {
            Schema::table('operasional.'.$tableName, function (Blueprint $table) use ($tableName) {

                $table->dropForeign('operasional_'.$tableName.'_staging_raw_id_foreign');

                $table->dropColumn('staging_raw_id');
            });
        }
    }
};
