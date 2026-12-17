<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function provenance(Blueprint $table): void
    {
        $table->string('source_file')->nullable();
        $table->integer('source_row_index')->nullable();
        $table->string('ingestion_run_id')->nullable();
        $table->timestamps();
    }

    public function up(): void
    {
        Schema::create('operasional.v2_infrastruktur_apbdesa', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->decimal('pendapatan_asli', 20, 2)->nullable();
            $table->decimal('dana_transfer', 20, 2)->nullable();
            $table->decimal('belanja_pegawai', 20, 2)->nullable();
            $table->decimal('belanja_modal', 20, 2)->nullable();
            $table->decimal('total_pendapatan', 20, 2)->nullable();
            $table->decimal('total_belanja', 20, 2)->nullable();
            $this->provenance($table);
        });

        Schema::create('operasional.v2_pemdes_lembaga_pemerintahan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('jumlah_aparat')->nullable();
            $table->integer('jumlah_perangkat')->nullable();
            $table->integer('anggota_bpd')->nullable();
            $table->integer('pendidikan_kades')->nullable();
            $table->integer('pendidikan_sekdes')->nullable();
            $this->provenance($table);
        });

        Schema::create('operasional.v2_pemdes_lembaga_kemasyarakatan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('jenis_lembaga')->index();
            $table->integer('jumlah')->nullable();
            $table->integer('anggota')->nullable();
            $table->integer('aktif')->nullable();
            $this->provenance($table);
        });

        Schema::create('operasional.v2_pemdes_lembaga_ekonomi', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('jenis_lembaga')->index();
            $table->integer('jumlah')->nullable();
            $table->integer('anggota')->nullable();
            $table->integer('status_aktif')->nullable();
            $this->provenance($table);
        });

        Schema::create('operasional.v2_pemdes_lembaga_keamanan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('anggota_hansip')->nullable();
            $table->integer('anggota_satgas')->nullable();
            $table->integer('pos_kamling')->nullable();
            $table->integer('kejadian_kriminal')->nullable();
            $table->integer('bencana_alam')->nullable();
            $table->integer('linmas')->nullable();
            $this->provenance($table);
        });

        Schema::create('operasional.v2_pemdes_pendidikan_aparat', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('kepala_desa')->nullable();
            $table->integer('sekretaris_desa')->nullable();
            $table->integer('kaur_pemerintahan')->nullable();
            $table->integer('kaur_pembangunan')->nullable();
            $table->integer('kaur_keuangan')->nullable();
            $this->provenance($table);
        });
    }

    public function down(): void
    {
        foreach ([
            'v2_infrastruktur_apbdesa', 'v2_pemdes_lembaga_pemerintahan',
            'v2_pemdes_lembaga_kemasyarakatan', 'v2_pemdes_lembaga_ekonomi',
            'v2_pemdes_lembaga_keamanan', 'v2_pemdes_pendidikan_aparat',
        ] as $table) {
            Schema::dropIfExists('operasional.' . $table);
        }
    }
};
