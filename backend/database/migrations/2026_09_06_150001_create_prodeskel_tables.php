<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('prodeskel_apbdesa', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->decimal('saldo_awal', 20, 2)->nullable();
            $table->string('pendapatan_asli_desa')->nullable();
            $table->string('pendapatan_transfer')->nullable();
            $table->string('pendapatan_lainnya')->nullable();
            $table->string('total_pendapatan')->nullable();
            $table->string('belanja_pegawai')->nullable();
            $table->string('belanja_barang_jasa')->nullable();
            $table->decimal('belanja_modal', 20, 2)->nullable();
            $table->string('belanja_tak_terduga')->nullable();
            $table->string('total_belanja')->nullable();
            $table->decimal('penerimaan_pembiayaan', 20, 2)->nullable();
            $table->decimal('pengeluaran_pembiayaan', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_apbdesa_unique_idx');
        });

        Schema::create('prodeskel_pendidikan_aparat', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('kepala_desa')->nullable();
            $table->string('sekretaris_desa')->nullable();
            $table->string('kaur_pemerintahan')->nullable();
            $table->string('kaur_pembangunan')->nullable();
            $table->string('kaur_keuangan')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_pendidikan_aparat_unique_idx');
        });

        Schema::create('prodeskel_lembaga_ekonomi', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('lembaga_ekonomi')->nullable()->index();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->string('kegiatan')->nullable();
            $table->string('pengurus')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'lembaga_ekonomi'], 'prodeskel_lembaga_ekonomi_unique_idx');
        });

        Schema::create('prodeskel_lembaga_keamanan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->decimal('anggota_hansip', 20, 2)->nullable();
            $table->string('anggota_satgas')->nullable();
            $table->string('pos_kamling')->nullable();
            $table->string('kejadian_kriminal')->nullable();
            $table->string('bencana_alam')->nullable();
            $table->decimal('ronda_malam', 20, 2)->nullable();
            $table->string('pelatihan')->nullable();
            $table->string('buku_tamu')->nullable();
            $table->string('posko_bencana')->nullable();
            $table->string('siskamling')->nullable();
            $table->string('linmas')->nullable();
            $table->string('mitra_koramil')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_lembaga_keamanan_unique_idx');
        });

        Schema::create('prodeskel_lembaga_kemasyarakatan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('lembaga_kemasyarakatan')->nullable()->index();
            $table->string('dasar_hukum')->nullable();
            $table->decimal('jumlah_pengurus', 20, 2)->nullable();
            $table->decimal('jumlah_anggota', 20, 2)->nullable();
            $table->decimal('jumlah_kegiatan', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'lembaga_kemasyarakatan'], 'prodeskel_lembaga_kemasyarakatan_unique_idx');
        });

        Schema::create('prodeskel_lembaga_pemerintahan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('dasar_hukum')->nullable();
            $table->decimal('jumlah_aparat', 20, 2)->nullable();
            $table->decimal('jumlah_perangkat', 20, 2)->nullable();
            $table->string('pendidikan_kades')->nullable();
            $table->string('pendidikan_sekdes')->nullable();
            $table->string('dasar_bpd')->nullable();
            $table->string('anggota_bpd')->nullable();
            $table->string('pendidikan_ketua_bpd')->nullable();
            $table->string('pendidikan_anggota_bpd')->nullable();
            $table->string('pendidikan_perangkat')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_lembaga_pemerintahan_unique_idx');
        });

        Schema::create('prodeskel_kesejahteraan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('pra_sejahtera')->nullable();
            $table->string('sejahtera_1')->nullable();
            $table->string('sejahtera_2')->nullable();
            $table->string('sejahtera_3')->nullable();
            $table->string('sejahtera_3_plus')->nullable();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_kesejahteraan_unique_idx');
        });

        Schema::create('prodeskel_mata_pencaharian', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('mata_pencaharian')->nullable()->index();
            $table->decimal('laki_laki', 20, 2)->nullable();
            $table->decimal('perempuan', 20, 2)->nullable();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'mata_pencaharian'], 'prodeskel_mata_pencaharian_unique_idx');
        });

        Schema::create('prodeskel_penduduk_dan_kk', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->decimal('laki_laki', 20, 2)->nullable();
            $table->decimal('perempuan', 20, 2)->nullable();
            $table->decimal('jumlah_penduduk', 20, 2)->nullable();
            $table->decimal('jumlah_kk', 20, 2)->nullable();
            $table->string('kepadatan')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_penduduk_dan_kk_unique_idx');
        });

        Schema::create('prodeskel_tenaga_kerja', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('kategori')->nullable()->index();
            $table->decimal('laki_laki', 20, 2)->nullable();
            $table->decimal('perempuan', 20, 2)->nullable();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->string('rasio')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'kategori'], 'prodeskel_tenaga_kerja_unique_idx');
        });

        Schema::create('prodeskel_tingkat_pendidikan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('tingkat_pendidikan')->nullable()->index();
            $table->decimal('laki_laki', 20, 2)->nullable();
            $table->decimal('perempuan', 20, 2)->nullable();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->string('rasio')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'tingkat_pendidikan'], 'prodeskel_tingkat_pendidikan_unique_idx');
        });

        Schema::create('prodeskel_sanitasi', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('sumur_resapan_air')->nullable();
            $table->string('mck_umum')->nullable();
            $table->string('jamban_keluarga')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_sanitasi_unique_idx');
        });

        Schema::create('prodeskel_sumber_air_bersih', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('jenis_sumber_air_bersih')->nullable()->index();
            $table->decimal('jumlah_unit', 20, 2)->nullable();
            $table->string('pemanfaat_kk')->nullable();
            $table->string('kondisi')->nullable();
            $table->string('rasio')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'jenis_sumber_air_bersih'], 'prodeskel_sumber_air_bersih_unique_idx');
        });

        Schema::create('prodeskel_tenaga_medis', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('tenaga_medis')->nullable()->index();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'tenaga_medis'], 'prodeskel_tenaga_medis_unique_idx');
        });

        Schema::create('prodeskel_adat_istiadat', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('pemangku_adat')->nullable();
            $table->string('kepengurusan_adat')->nullable();
            $table->string('rumah_adat')->nullable();
            $table->string('barang_pusaka')->nullable();
            $table->string('naskah')->nullable();
            $table->string('lainnya')->nullable();
            $table->string('musyawarah_adat')->nullable();
            $table->string('sangsi_adat')->nullable();
            $table->string('upacara_perkawinan')->nullable();
            $table->string('upacara_kematian')->nullable();
            $table->string('upacara_kelahiran')->nullable();
            $table->string('upacara_cocok_tanam')->nullable();
            $table->string('upacara_panen')->nullable();
            $table->string('upacara_tolak_bala')->nullable();
            $table->string('pakaian_adat')->nullable();
            $table->string('seni_tari')->nullable();
            $table->string('seni_suara')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_adat_istiadat_unique_idx');
        });

        Schema::create('prodeskel_pariwisata', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('jenis_pariwisata')->nullable()->index();
            $table->decimal('luas_m2', 20, 2)->nullable();
            $table->string('pemanfaatan')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'jenis_pariwisata'], 'prodeskel_pariwisata_unique_idx');
        });

        Schema::create('prodeskel_partisipasi_politik', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('jenis_pemilu')->nullable()->index();
            $table->decimal('pemilih_perempuan', 20, 2)->nullable();
            $table->decimal('pemilih_laki_laki', 20, 2)->nullable();
            $table->decimal('jumlah_pemilih', 20, 2)->nullable();
            $table->decimal('penggunaan_hak_pilih_perempuan', 20, 2)->nullable();
            $table->decimal('penggunaan_hak_pilih_laki_laki', 20, 2)->nullable();
            $table->decimal('jumlah_penggunaan_hak_pilih', 20, 2)->nullable();
            $table->string('tingkat_partisipasi')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'jenis_pemilu'], 'prodeskel_partisipasi_politik_unique_idx');
        });

        Schema::create('prodeskel_bpd', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('gedung_kantor')->nullable();
            $table->string('kondisi_gedung')->nullable();
            $table->string('balai_bpd')->nullable();
            $table->string('kondisi_balai')->nullable();
            $table->string('ruang_kerja')->nullable();
            $table->string('kondisi_ruang')->nullable();
            $table->string('meja')->nullable();
            $table->string('kursi')->nullable();
            $table->string('lemari')->nullable();
            $table->string('komputer')->nullable();
            $table->string('mesin_tik')->nullable();
            $table->string('buku_administrasi')->nullable();
            $table->string('buku_kegiatan')->nullable();
            $table->string('buku_keputusan')->nullable();
            $table->string('buku_ekspedisi')->nullable();
            $table->string('buku_agenda')->nullable();
            $table->string('alat_tulis')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_bpd_unique_idx');
        });

        Schema::create('prodeskel_bumdes', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('bumdes')->nullable();
            $table->string('badan_hukum')->nullable();
            $table->string('pengurus')->nullable();
            $table->decimal('jumlah_karyawan', 20, 2)->nullable();
            $table->string('unit_usaha')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_bumdes_unique_idx');
        });

        Schema::create('prodeskel_karang_taruna', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('karang_taruna')->nullable();
            $table->string('kepengurusan')->nullable();
            $table->string('buku_administrasi')->nullable();
            $table->string('kegiatan')->nullable();
            $table->decimal('jumlah_anggota', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_karang_taruna_unique_idx');
        });

        Schema::create('prodeskel_lkd_lkk', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('lkd_lkk')->nullable();
            $table->string('kepengurusan')->nullable();
            $table->string('buku_administrasi')->nullable();
            $table->string('kegiatan')->nullable();
            $table->decimal('jumlah_lkd', 20, 2)->nullable();
            $table->decimal('jumlah_pengurus', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_lkd_lkk_unique_idx');
        });

        Schema::create('prodeskel_lkmd_lpm', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('lkmd_lpm')->nullable();
            $table->string('kepengurusan')->nullable();
            $table->string('buku_administrasi')->nullable();
            $table->string('kegiatan')->nullable();
            $table->decimal('jumlah_lkmd', 20, 2)->nullable();
            $table->decimal('jumlah_pengurus', 20, 2)->nullable();
            $table->decimal('jumlah_kegiatan', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_lkmd_lpm_unique_idx');
        });

        Schema::create('prodeskel_pkk', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('pkk')->nullable();
            $table->string('kepengurusan')->nullable();
            $table->string('buku_administrasi')->nullable();
            $table->string('kegiatan')->nullable();
            $table->decimal('jumlah_pokja', 20, 2)->nullable();
            $table->decimal('jumlah_kader', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_pkk_unique_idx');
        });

        Schema::create('prodeskel_air_bersih', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('sumur_pompa')->nullable();
            $table->string('sumur_gali')->nullable();
            $table->string('hidran_umum')->nullable();
            $table->string('pah')->nullable();
            $table->string('tangki_air_bersih')->nullable();
            $table->string('embung')->nullable();
            $table->string('mata_air')->nullable();
            $table->string('pengolahan_air')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_air_bersih_unique_idx');
        });

        Schema::create('prodeskel_kantor_desa_kelurahan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('kantor')->nullable();
            $table->string('kondisi')->nullable();
            $table->string('balai_desa')->nullable();
            $table->string('rudin_kades')->nullable();
            $table->string('rudin_perangkat')->nullable();
            $table->string('listrik')->nullable();
            $table->string('air_bersih')->nullable();
            $table->string('telepon')->nullable();
            $table->string('ruang_kerja')->nullable();
            $table->string('mesin_tik')->nullable();
            $table->string('meja')->nullable();
            $table->string('kursi')->nullable();
            $table->string('lemari_arsip')->nullable();
            $table->string('komputer')->nullable();
            $table->string('mesin_fax')->nullable();
            $table->string('kendaraan_dinas')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_kantor_desa_kelurahan_unique_idx');
        });

        Schema::create('prodeskel_kesehatan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('prasarana')->nullable()->index();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'prasarana'], 'prodeskel_kesehatan_unique_idx');
        });

        Schema::create('prodeskel_pendidikan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('jenis_sekolah')->nullable()->index();
            $table->decimal('jumlah_sekolah', 20, 2)->nullable();
            $table->string('sekolah_negeri')->nullable();
            $table->string('sekolah_swasta')->nullable();
            $table->decimal('sekolah_milik_desa', 20, 2)->nullable();
            $table->string('pengajar')->nullable();
            $table->string('siswa')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'jenis_sekolah'], 'prodeskel_pendidikan_unique_idx');
        });

        Schema::create('prodeskel_saluran_irigasi', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->decimal('irigasi_primer_m', 20, 2)->nullable();
            $table->decimal('irigasi_primer_rusak_persen', 20, 2)->nullable();
            $table->decimal('irigasi_skunder_m', 20, 2)->nullable();
            $table->decimal('irigasi_skunder_rusak_persen', 20, 2)->nullable();
            $table->decimal('irigasi_tersier_m', 20, 2)->nullable();
            $table->decimal('irigasi_tersier_rusak_persen', 20, 2)->nullable();
            $table->string('pintu_sadap')->nullable();
            $table->decimal('pintu_sadap_rusak_persen', 20, 2)->nullable();
            $table->string('pintu_pembagi_air')->nullable();
            $table->decimal('pintu_pembagi_air_rusak_persen', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_saluran_irigasi_unique_idx');
        });

        Schema::create('prodeskel_sampah', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('tps')->nullable();
            $table->string('tpa')->nullable();
            $table->string('incinerator')->nullable();
            $table->string('gerobak')->nullable();
            $table->string('tong_sampah')->nullable();
            $table->string('truk_sampah')->nullable();
            $table->string('satgas_kebersihan')->nullable();
            $table->string('anggota_satgas')->nullable();
            $table->string('pengelolaan_sampah')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_sampah_unique_idx');
        });

        Schema::create('prodeskel_sumber_energi', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('pln_kk')->nullable();
            $table->string('diesel_umum_kk')->nullable();
            $table->string('genset_pribadi_kk')->nullable();
            $table->decimal('lampu_minyak_kk', 20, 2)->nullable();
            $table->string('kayu_bakar_kk')->nullable();
            $table->string('batubara_kk')->nullable();
            $table->string('tanpa_lampu_kk')->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_sumber_energi_unique_idx');
        });

        Schema::create('prodeskel_transportasi', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('kategori')->nullable();
            $table->string('jenis_prasarana')->nullable()->index();
            $table->decimal('baik_km', 20, 2)->nullable();
            $table->decimal('rusak_km', 20, 2)->nullable();
            $table->decimal('jumlah_km', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'jenis_prasarana'], 'prodeskel_transportasi_unique_idx');
        });

        Schema::create('prodeskel_apotik_hidup', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('komoditas')->nullable()->index();
            $table->decimal('luas_panen_ha', 20, 2)->nullable();
            $table->decimal('produksi_ton', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'komoditas'], 'prodeskel_apotik_hidup_unique_idx');
        });

        Schema::create('prodeskel_bahan_galian', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('bahan_galian')->nullable()->index();
            $table->decimal('produksi', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'bahan_galian'], 'prodeskel_bahan_galian_unique_idx');
        });

        Schema::create('prodeskel_buah_buahan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('komoditas')->nullable()->index();
            $table->decimal('luas_panen_ha', 20, 2)->nullable();
            $table->decimal('produksi_ton', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'komoditas'], 'prodeskel_buah_buahan_unique_idx');
        });

        Schema::create('prodeskel_budi_daya_air_tawar', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('alat_produksi')->nullable()->index();
            $table->decimal('jumlah', 20, 2)->nullable();
            $table->decimal('produksi_ton', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'alat_produksi'], 'prodeskel_budi_daya_air_tawar_unique_idx');
        });

        Schema::create('prodeskel_hasil_hutan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('komoditas')->nullable()->index();
            $table->decimal('produksi_ton', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'komoditas'], 'prodeskel_hasil_hutan_unique_idx');
        });

        Schema::create('prodeskel_hasil_tangkapan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('komoditas')->nullable()->index();
            $table->decimal('produksi_ton', 20, 2)->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'komoditas'], 'prodeskel_hasil_tangkapan_unique_idx');
        });

        Schema::create('prodeskel_perkebunan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('komoditas')->nullable()->index();
            $table->decimal('luas_swasta_ha', 20, 2)->nullable();
            $table->decimal('produksi_swasta_ton', 20, 2)->nullable();
            $table->decimal('luas_rakyat_ha', 20, 2)->nullable();
            $table->decimal('produksi_rakyat_ton', 20, 2)->nullable();
            $table->decimal('luas_perkebunan_ha', 20, 2)->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'komoditas'], 'prodeskel_perkebunan_unique_idx');
        });

        Schema::create('prodeskel_peternakan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->decimal('jumlah_ternak', 20, 2)->nullable();
            $table->string('komoditas')->nullable()->index();
            $table->decimal('hasil_produksi', 20, 2)->nullable();
            $table->string('satuan')->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'komoditas'], 'prodeskel_peternakan_unique_idx');
        });

        Schema::create('prodeskel_tanaman_pangan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->string('komoditas')->nullable()->index();
            $table->decimal('luas_panen', 20, 2)->nullable();
            $table->decimal('produksi_ton', 20, 2)->nullable();
            $table->decimal('nilai_produksi_rp', 20, 2)->nullable();
            $table->decimal('biaya_produksi_rp', 20, 2)->nullable();
            $table->decimal('saldo_produksi_rp', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal', 'komoditas'], 'prodeskel_tanaman_pangan_unique_idx');
        });

        Schema::create('prodeskel_jenis_lahan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->decimal('tanah_sawah_ha', 20, 2)->nullable();
            $table->decimal('tanah_kering_ha', 20, 2)->nullable();
            $table->decimal('tanah_basah_ha', 20, 2)->nullable();
            $table->decimal('tanah_perkebunan_ha', 20, 2)->nullable();
            $table->decimal('fasilitas_umum_ha', 20, 2)->nullable();
            $table->decimal('tanah_hutan_ha', 20, 2)->nullable();
            $table->decimal('total_luas_ha', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_jenis_lahan_unique_idx');
        });

        Schema::create('prodeskel_kepemilikan_hutan', function (Blueprint $table) {
            $table->id();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten_kota')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('status')->nullable();
            $table->string('kode_pum')->nullable()->index();
            $table->string('desa_kelurahan')->nullable();
            $table->date('tanggal')->nullable()->index();
            $table->decimal('milik_negara_ha', 20, 2)->nullable();
            $table->decimal('milik_adat_ha', 20, 2)->nullable();
            $table->decimal('perhutani_ha', 20, 2)->nullable();
            $table->decimal('milik_masyarakat_ha', 20, 2)->nullable();
            $table->decimal('luas_hutan_ha', 20, 2)->nullable();
            $table->timestamps();
            $table->unique(['kode_pum', 'tanggal'], 'prodeskel_kepemilikan_hutan_unique_idx');
        });

    }

    public function down()
    {
        Schema::dropIfExists('prodeskel_apbdesa');
        Schema::dropIfExists('prodeskel_pendidikan_aparat');
        Schema::dropIfExists('prodeskel_lembaga_ekonomi');
        Schema::dropIfExists('prodeskel_lembaga_keamanan');
        Schema::dropIfExists('prodeskel_lembaga_kemasyarakatan');
        Schema::dropIfExists('prodeskel_lembaga_pemerintahan');
        Schema::dropIfExists('prodeskel_kesejahteraan');
        Schema::dropIfExists('prodeskel_mata_pencaharian');
        Schema::dropIfExists('prodeskel_penduduk_dan_kk');
        Schema::dropIfExists('prodeskel_tenaga_kerja');
        Schema::dropIfExists('prodeskel_tingkat_pendidikan');
        Schema::dropIfExists('prodeskel_sanitasi');
        Schema::dropIfExists('prodeskel_sumber_air_bersih');
        Schema::dropIfExists('prodeskel_tenaga_medis');
        Schema::dropIfExists('prodeskel_adat_istiadat');
        Schema::dropIfExists('prodeskel_pariwisata');
        Schema::dropIfExists('prodeskel_partisipasi_politik');
        Schema::dropIfExists('prodeskel_bpd');
        Schema::dropIfExists('prodeskel_bumdes');
        Schema::dropIfExists('prodeskel_karang_taruna');
        Schema::dropIfExists('prodeskel_lkd_lkk');
        Schema::dropIfExists('prodeskel_lkmd_lpm');
        Schema::dropIfExists('prodeskel_pkk');
        Schema::dropIfExists('prodeskel_air_bersih');
        Schema::dropIfExists('prodeskel_kantor_desa_kelurahan');
        Schema::dropIfExists('prodeskel_kesehatan');
        Schema::dropIfExists('prodeskel_pendidikan');
        Schema::dropIfExists('prodeskel_saluran_irigasi');
        Schema::dropIfExists('prodeskel_sampah');
        Schema::dropIfExists('prodeskel_sumber_energi');
        Schema::dropIfExists('prodeskel_transportasi');
        Schema::dropIfExists('prodeskel_apotik_hidup');
        Schema::dropIfExists('prodeskel_bahan_galian');
        Schema::dropIfExists('prodeskel_buah_buahan');
        Schema::dropIfExists('prodeskel_budi_daya_air_tawar');
        Schema::dropIfExists('prodeskel_hasil_hutan');
        Schema::dropIfExists('prodeskel_hasil_tangkapan');
        Schema::dropIfExists('prodeskel_perkebunan');
        Schema::dropIfExists('prodeskel_peternakan');
        Schema::dropIfExists('prodeskel_tanaman_pangan');
        Schema::dropIfExists('prodeskel_jenis_lahan');
        Schema::dropIfExists('prodeskel_kepemilikan_hutan');
    }
};
