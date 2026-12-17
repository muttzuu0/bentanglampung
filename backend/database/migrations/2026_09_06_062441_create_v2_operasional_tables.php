<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function addProvenanceColumns(Blueprint $table) {
        $table->string('source_file')->nullable();
        $table->integer('source_row_index')->nullable();
        $table->string('ingestion_run_id')->nullable();
        $table->timestamps();
    }

    public function up(): void
    {

        Schema::create('operasional.v2_sosial_kesejahteraan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('pra_sejahtera')->nullable();
            $table->integer('sejahtera_1')->nullable();
            $table->integer('sejahtera_2')->nullable();
            $table->integer('sejahtera_3')->nullable();
            $table->integer('sejahtera_3_plus')->nullable();
            $table->integer('jumlah')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_sosial_mata_pencaharian', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('mata_pencaharian')->index();
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_sosial_penduduk_kk', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah_penduduk')->nullable();
            $table->integer('jumlah_kk')->nullable();
            $table->float('kepadatan')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_sosial_tenaga_kerja', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('kategori')->index();
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah')->nullable();
            $table->float('rasio')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_sosial_tingkat_pendidikan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('tingkat_pendidikan')->index();
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah')->nullable();
            $table->float('rasio')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_kesehatan_sanitasi', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('sumur_resapan_air')->nullable();
            $table->integer('mck_umum')->nullable();
            $table->integer('jamban_keluarga')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_kesehatan_sumber_air', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('jenis_sumber_air_bersih')->index();
            $table->integer('jumlah_unit')->nullable();
            $table->integer('pemanfaat_kk')->nullable();
            $table->string('kondisi')->nullable();
            $table->float('rasio')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_kesehatan_tenaga_medis', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('tenaga_medis')->index();
            $table->integer('jumlah')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_kesehatan_prasarana', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('prasarana')->index();
            $table->integer('jumlah')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_sosial_adat_istiadat', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('pemangku_adat')->nullable();
            $table->string('kepengurusan_adat')->nullable();
            $table->string('rumah_adat')->nullable();
            $table->string('barang_pusaka')->nullable();
            $table->string('naskah')->nullable();
            $table->string('lainnya')->nullable();
            $table->string('musyawarah_adat')->nullable();
            $table->string('sangsi_adat')->nullable();
            $table->string('upacara_perkawinan')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_pariwisata', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('jenis_pariwisata')->index();
            $table->float('luas_m2')->nullable();
            $table->string('pemanfaatan')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_sosial_partisipasi_politik', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('jenis_pemilu')->index();
            $table->integer('pemilih_perempuan')->nullable();
            $table->integer('pemilih_laki_laki')->nullable();
            $table->integer('jumlah_pemilih')->nullable();
            $table->integer('penggunaan_hak_pilih_perempuan')->nullable();
            $table->integer('penggunaan_hak_pilih_laki_laki')->nullable();
            $table->integer('jumlah_penggunaan_hak_pilih')->nullable();
            $table->float('tingkat_partisipasi')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_infrastruktur_air_bersih', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('sumur_pompa')->nullable();
            $table->integer('sumur_gali')->nullable();
            $table->integer('hidran_umum')->nullable();
            $table->integer('pah')->nullable();
            $table->integer('tangki_air_bersih')->nullable();
            $table->integer('embung')->nullable();
            $table->integer('mata_air')->nullable();
            $table->integer('pengolahan_air')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_infrastruktur_kantor', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('kantor')->nullable();
            $table->string('kondisi')->nullable();
            $table->string('balai_desa')->nullable();
            $table->string('rudin_kades')->nullable();
            $table->string('rudin_perangkat')->nullable();
            $table->string('listrik')->nullable();
            $table->string('air_bersih')->nullable();
            $table->string('telepon')->nullable();
            $table->integer('ruang_kerja')->nullable();
            $table->integer('mesin_tik')->nullable();
            $table->integer('meja')->nullable();
            $table->integer('kursi')->nullable();
            $table->integer('lemari_arsip')->nullable();
            $table->integer('komputer')->nullable();
            $table->integer('mesin_fax')->nullable();
            $table->integer('kendaraan_dinas')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_pendidikan_sekolah', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('jenis_sekolah')->index();
            $table->integer('jumlah_sekolah')->nullable();
            $table->integer('sekolah_negeri')->nullable();
            $table->integer('sekolah_swasta')->nullable();
            $table->integer('sekolah_milik_desa')->nullable();
            $table->integer('pengajar')->nullable();
            $table->integer('siswa')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_infrastruktur_irigasi', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->float('irigasi_primer_m')->nullable();
            $table->float('irigasi_primer_rusak_persen')->nullable();
            $table->float('irigasi_skunder_m')->nullable();
            $table->float('irigasi_skunder_rusak_persen')->nullable();
            $table->float('irigasi_tersier_m')->nullable();
            $table->float('irigasi_tersier_rusak_persen')->nullable();
            $table->integer('pintu_sadap')->nullable();
            $table->float('pintu_sadap_rusak_persen')->nullable();
            $table->integer('pintu_pembagi_air')->nullable();
            $table->float('pintu_pembagi_air_rusak_persen')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_infrastruktur_sampah', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('tps')->nullable();
            $table->integer('tpa')->nullable();
            $table->string('incinerator')->nullable();
            $table->integer('gerobak')->nullable();
            $table->integer('tong_sampah')->nullable();
            $table->integer('truk_sampah')->nullable();
            $table->integer('satgas_kebersihan')->nullable();
            $table->integer('anggota_satgas')->nullable();
            $table->string('pengelolaan_sampah')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_infrastruktur_energi', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('pln_kk')->nullable();
            $table->integer('diesel_umum_kk')->nullable();
            $table->integer('genset_pribadi_kk')->nullable();
            $table->integer('lampu_minyak_kk')->nullable();
            $table->integer('kayu_bakar_kk')->nullable();
            $table->integer('batubara_kk')->nullable();
            $table->integer('tanpa_lampu_kk')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_infrastruktur_transportasi', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('kategori')->index();
            $table->string('jenis_prasarana')->index();
            $table->float('baik_km')->nullable();
            $table->float('rusak_km')->nullable();
            $table->float('jumlah_km')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_apotik_hidup', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('komoditas')->index();
            $table->float('luas_panen_ha')->nullable();
            $table->float('produksi_ton')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_bahan_galian', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('bahan_galian')->index();
            $table->string('produksi')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_buah', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('komoditas')->index();
            $table->float('luas_panen_ha')->nullable();
            $table->float('produksi_ton')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_air_tawar', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('alat_produksi')->index();
            $table->float('jumlah')->nullable();
            $table->float('produksi_ton')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_hasil_hutan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('komoditas')->index();
            $table->float('produksi_ton')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_tangkapan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('komoditas')->index();
            $table->float('produksi_ton')->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_perkebunan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('komoditas')->index();
            $table->float('luas_swasta_ha')->nullable();
            $table->float('produksi_swasta_ton')->nullable();
            $table->float('luas_rakyat_ha')->nullable();
            $table->float('produksi_rakyat_ton')->nullable();
            $table->float('luas_perkebunan_ha')->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_peternakan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->integer('jumlah_ternak')->nullable();
            $table->string('komoditas')->index();
            $table->float('hasil_produksi')->nullable();
            $table->string('satuan')->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_produksi_tanaman_pangan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->string('komoditas')->index();
            $table->float('luas_panen')->nullable();
            $table->float('produksi_ton')->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_lahan_jenis', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->float('tanah_sawah_ha')->nullable();
            $table->float('tanah_kering_ha')->nullable();
            $table->float('tanah_basah_ha')->nullable();
            $table->float('tanah_perkebunan_ha')->nullable();
            $table->float('fasilitas_umum_ha')->nullable();
            $table->float('tanah_hutan_ha')->nullable();
            $table->float('total_luas_ha')->nullable();
            $this->addProvenanceColumns($table);
        });

        Schema::create('operasional.v2_lahan_hutan', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id')->index();
            $table->date('tanggal')->nullable();
            $table->float('milik_negara_ha')->nullable();
            $table->float('milik_adat_ha')->nullable();
            $table->float('perhutani_ha')->nullable();
            $table->float('milik_masyarakat_ha')->nullable();
            $table->float('luas_hutan_ha')->nullable();
            $this->addProvenanceColumns($table);
        });
    }

    public function down(): void
    {
        $tables = [
            'v2_sosial_kesejahteraan', 'v2_sosial_mata_pencaharian', 'v2_sosial_penduduk_kk',
            'v2_sosial_tenaga_kerja', 'v2_sosial_tingkat_pendidikan', 'v2_kesehatan_sanitasi',
            'v2_kesehatan_sumber_air', 'v2_kesehatan_tenaga_medis', 'v2_kesehatan_prasarana',
            'v2_sosial_adat_istiadat', 'v2_pariwisata', 'v2_sosial_partisipasi_politik',
            'v2_infrastruktur_air_bersih', 'v2_infrastruktur_kantor', 'v2_pendidikan_sekolah',
            'v2_infrastruktur_irigasi', 'v2_infrastruktur_sampah', 'v2_infrastruktur_energi',
            'v2_infrastruktur_transportasi', 'v2_produksi_apotik_hidup', 'v2_produksi_bahan_galian',
            'v2_produksi_buah', 'v2_produksi_air_tawar', 'v2_produksi_hasil_hutan',
            'v2_produksi_tangkapan', 'v2_produksi_perkebunan', 'v2_produksi_peternakan',
            'v2_produksi_tanaman_pangan', 'v2_lahan_jenis', 'v2_lahan_hutan'
        ];

        foreach ($tables as $table) {
            Schema::dropIfExists("operasional.{$table}");
        }
    }
};
