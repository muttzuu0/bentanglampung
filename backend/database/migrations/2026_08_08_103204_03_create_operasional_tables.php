<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {

        Schema::create('operasional.produksi', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->integer('tahun');
            $table->string('kategori', 100);
            $table->string('komoditas', 150);
            $table->decimal('jumlah', 12, 2)->nullable();
            $table->string('satuan', 50)->nullable();
            $table->timestamps();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
            $table->unique(['desa_id', 'tahun', 'komoditas']);
            $table->index('tahun');
            $table->index('kategori');
        });

        Schema::create('operasional.infrastruktur', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('kategori');
            $table->string('indikator');
            $table->decimal('nilai', 12, 2)->nullable();
            $table->string('satuan')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.apb_desa', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->integer('tahun');
            $table->decimal('pendapatan', 15, 2)->nullable();
            $table->decimal('belanja', 15, 2)->nullable();
            $table->decimal('pembiayaan', 15, 2)->nullable();
            $table->timestamps();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.fasilitas_kesehatan', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('jenis');
            $table->integer('jumlah')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.statistik_penduduk', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->date('tanggal_update')->nullable();
            $table->integer('jumlah_penduduk')->nullable();
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah_kk')->nullable();
            $table->decimal('kepadatan', 10, 2)->nullable();
            $table->timestamps();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.fasilitas_pendidikan', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('jenis');
            $table->integer('jumlah')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.mata_pencaharian', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('kategori');
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('total')->nullable();
            $table->date('tanggal_update')->nullable();
            $table->timestamps();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.kesejahteraan', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->date('tanggal_update')->nullable();
            $table->integer('pra_sejahtera')->nullable();
            $table->integer('sejahtera_1')->nullable();
            $table->integer('sejahtera_2')->nullable();
            $table->integer('sejahtera_3')->nullable();
            $table->integer('sejahtera_3_plus')->nullable();
            $table->integer('jumlah_kk')->nullable();
            $table->timestamps();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.sanitasi', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('indikator');
            $table->decimal('nilai', 12, 2)->nullable();
            $table->string('satuan')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.sumber_air', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('indikator');
            $table->decimal('nilai', 12, 2)->nullable();
            $table->string('satuan')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.tenaga_kerja', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('kategori');
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('total')->nullable();
            $table->date('tanggal_update')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.tenaga_medis', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->string('jenis');
            $table->integer('jumlah')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });

        Schema::create('operasional.kelembagaan', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('desa_id');
            $table->integer('tahun');
            $table->string('jenis_lembaga', 100);
            $table->string('nama_lembaga', 150);
            $table->boolean('status_aktif')->default(true);
            $table->timestamps();

            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('operasional.kelembagaan');
        Schema::dropIfExists('operasional.tenaga_medis');
        Schema::dropIfExists('operasional.tenaga_kerja');
        Schema::dropIfExists('operasional.sumber_air');
        Schema::dropIfExists('operasional.sanitasi');
        Schema::dropIfExists('operasional.kesejahteraan');
        Schema::dropIfExists('operasional.mata_pencaharian');
        Schema::dropIfExists('operasional.fasilitas_pendidikan');
        Schema::dropIfExists('operasional.statistik_penduduk');
        Schema::dropIfExists('operasional.fasilitas_kesehatan');
        Schema::dropIfExists('operasional.apb_desa');
        Schema::dropIfExists('operasional.infrastruktur');
        Schema::dropIfExists('operasional.produksi');
    }
};
