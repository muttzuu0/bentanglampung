<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {

        Schema::create('operasional.produksi_air_tawar', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_ikan', 255)->default('');
            $table->decimal('jumlah', 12, 2)->nullable();
            $table->decimal('produksi_ton', 12, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_ikan'], 'uq_can_f720e13fb1');
        });

        Schema::create('operasional.produksi_apotik_hidup', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('tanaman', 255)->default('');
            $table->decimal('luas_panen_ha', 12, 2)->nullable();
            $table->decimal('produksi_ton', 12, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'tanaman'], 'uq_can_8ed694272c');
        });

        Schema::create('operasional.produksi_bahan_galian', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('bahan_galian', 255)->default('');
            $table->string('produksi', 255)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'bahan_galian'], 'uq_can_c8b95953de');
        });

        Schema::create('operasional.produksi_buah', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('komoditas', 255)->default('');
            $table->decimal('luas_panen_ha', 12, 2)->nullable();
            $table->decimal('produksi_ton', 13, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'komoditas'], 'uq_can_65789b10b4');
        });

        Schema::create('operasional.produksi_hasil_hutan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('hasil_hutan', 255)->default('');
            $table->decimal('produksi_ton', 15, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'hasil_hutan'], 'uq_can_fc2b3e64b6');
        });

        Schema::create('operasional.produksi_perkebunan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('komoditas', 255)->default('');
            $table->decimal('luas_swasta_ha', 12, 2)->nullable();
            $table->decimal('produksi_swasta_ton', 15, 2)->nullable();
            $table->decimal('luas_rakyat_ha', 12, 2)->nullable();
            $table->decimal('produksi_rakyat_ton', 17, 2)->nullable();
            $table->decimal('luas_perkebunan_ha', 12, 2)->nullable();
            $table->bigInteger('nilai_produksi_rp')->nullable();
            $table->bigInteger('biaya_produksi_rp')->nullable();
            $table->bigInteger('saldo_produksi_rp')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'komoditas'], 'uq_can_d4e3d86102');
        });

        Schema::create('operasional.produksi_peternakan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_ternak', 255)->default('');
            $table->integer('jumlah_ternak')->nullable();
            $table->decimal('hasil_produksi', 12, 2)->nullable();
            $table->bigInteger('nilai_produksi_rp')->nullable();
            $table->bigInteger('biaya_produksi_rp')->nullable();
            $table->bigInteger('saldo_produksi_rp')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_ternak'], 'uq_can_19125ae691');
        });

        Schema::create('operasional.produksi_tanaman_pangan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('komoditas', 255)->default('');
            $table->decimal('luas_panen', 12, 2)->nullable();
            $table->decimal('produksi_ton', 15, 2)->nullable();
            $table->bigInteger('nilai_produksi_rp')->nullable();
            $table->bigInteger('biaya_produksi_rp')->nullable();
            $table->bigInteger('saldo_produksi_rp')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'komoditas'], 'uq_can_18617439a0');
        });

        Schema::create('operasional.produksi_tangkapan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('sarana', 255)->default('');
            $table->decimal('produksi_ton', 14, 2)->nullable();
            $table->bigInteger('nilai_produksi_rp')->nullable();
            $table->bigInteger('biaya_produksi_rp')->nullable();
            $table->bigInteger('saldo_produksi_rp')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'sarana'], 'uq_can_e633a7a5af');
        });

        Schema::create('operasional.infrastruktur_air_bersih', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('sumur_pompa')->nullable();
            $table->integer('sumur_gali')->nullable();
            $table->integer('hidran_umum')->nullable();
            $table->integer('pah')->nullable();
            $table->integer('tangki_air_bersih')->nullable();
            $table->integer('embung')->nullable();
            $table->integer('mata_air')->nullable();
            $table->integer('pengolahan_air')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_ba567e8e51');
        });

        Schema::create('operasional.infrastruktur_kantor', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('ruang_kerja')->nullable();
            $table->integer('meja')->nullable();
            $table->integer('kursi')->nullable();
            $table->integer('komputer')->nullable();
            $table->integer('kendaraan_dinas')->nullable();
            $table->string('kantor', 255)->nullable();
            $table->string('kondisi', 255)->nullable();
            $table->string('balai_desa', 255)->nullable();
            $table->string('rudin_kades', 255)->nullable();
            $table->string('rudin_perangkat', 255)->nullable();
            $table->string('listrik', 255)->nullable();
            $table->string('air_bersih', 255)->nullable();
            $table->string('telepon', 255)->nullable();
            $table->string('mesin_tik', 255)->nullable();
            $table->string('lemari_arsip', 255)->nullable();
            $table->string('mesin_fax', 255)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_431d451cde');
        });

        Schema::create('operasional.infrastruktur_energi', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('pln_kk')->nullable();
            $table->integer('diesel_umum_kk')->nullable();
            $table->integer('genset_pribadi_kk')->nullable();
            $table->integer('lampu_minyak_kk')->nullable();
            $table->integer('kayu_bakar_kk')->nullable();
            $table->integer('batubara_kk')->nullable();
            $table->integer('tanpa_lampu_kk')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_57427c4b69');
        });

        Schema::create('operasional.infrastruktur_irigasi', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->decimal('irigasi_primer_m', 13, 2)->nullable();
            $table->decimal('irigasi_primer_rusak_persen', 12, 2)->nullable();
            $table->decimal('irigasi_skunder_m', 13, 2)->nullable();
            $table->decimal('irigasi_skunder_rusak_persen', 12, 2)->nullable();
            $table->decimal('irigasi_tersier_m', 13, 2)->nullable();
            $table->decimal('irigasi_tersier_rusak_persen', 12, 2)->nullable();
            $table->integer('pintu_sadap')->nullable();
            $table->decimal('pintu_sadap_rusak_persen', 12, 2)->nullable();
            $table->integer('pintu_pembagi_air')->nullable();
            $table->decimal('pintu_pembagi_air_rusak_persen', 12, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_40df69757d');
        });

        Schema::create('operasional.infrastruktur_sampah', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('tps')->nullable();
            $table->integer('tpa')->nullable();
            $table->integer('gerobak')->nullable();
            $table->integer('tong_sampah')->nullable();
            $table->integer('truk_sampah')->nullable();
            $table->integer('satgas_kebersihan')->nullable();
            $table->integer('anggota_satgas')->nullable();
            $table->string('incinerator', 255)->nullable();
            $table->string('pengelolaan_sampah', 255)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_49363fedb5');
        });

        Schema::create('operasional.infrastruktur_transportasi', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('kategori', 255)->default('');
            $table->string('jenis_prasarana', 255)->default('');
            $table->decimal('baik_km', 14, 2)->nullable();
            $table->decimal('rusak_km', 16, 2)->nullable();
            $table->decimal('jumlah_km', 16, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'kategori', 'jenis_prasarana'], 'uq_can_67cead7fc5');
        });

        Schema::create('operasional.pemdes_lembaga_ekonomi', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('kategori', 255)->default('');
            $table->string('status_aktif', 255)->default('');
            $table->integer('jumlah')->nullable();
            $table->integer('anggota')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'kategori', 'status_aktif'], 'uq_can_cae3e05754');
        });

        Schema::create('operasional.pemdes_lembaga_keamanan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('anggota_hansip')->nullable();
            $table->integer('anggota_satgas')->nullable();
            $table->integer('kejadian_kriminal')->nullable();
            $table->integer('bencana_alam')->nullable();
            $table->integer('linmas')->nullable();
            $table->string('pos_kamling_status', 255)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_bc4f0404bd');
        });

        Schema::create('operasional.pemdes_lembaga_kemasyarakatan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_lembaga', 255)->default('');
            $table->bigInteger('jumlah')->nullable();
            $table->integer('anggota')->nullable();
            $table->integer('aktif')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_lembaga'], 'uq_can_21ecd509c9');
        });

        Schema::create('operasional.sosial_kesejahteraan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('pra_sejahtera')->nullable();
            $table->integer('sejahtera_1')->nullable();
            $table->integer('sejahtera_2')->nullable();
            $table->integer('sejahtera_3')->nullable();
            $table->integer('sejahtera_3_plus')->nullable();
            $table->integer('jumlah')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_72afb1a9b0');
        });

        Schema::create('operasional.sosial_mata_pencaharian', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('sektor', 255)->default('');
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'sektor'], 'uq_can_faeb2f7250');
        });

        Schema::create('operasional.sosial_penduduk_kk', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah_penduduk')->nullable();
            $table->integer('jumlah_kk')->nullable();
            $table->integer('kepadatan')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_10233728f2');
        });

        Schema::create('operasional.sosial_tenaga_kerja', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('kelompok_usia', 255)->default('');
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah')->nullable();
            $table->decimal('rasio', 12, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'kelompok_usia'], 'uq_can_b7d60ffb97');
        });

        Schema::create('operasional.kesehatan_prasarana', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_prasarana', 255)->default('');
            $table->integer('jumlah')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_prasarana'], 'uq_can_9c2565f911');
        });

        Schema::create('operasional.kesehatan_sanitasi', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('sumur_resapan_air')->nullable();
            $table->integer('mck_umum')->nullable();
            $table->integer('jamban_keluarga')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_bb08eff749');
        });

        Schema::create('operasional.kesehatan_sumber_air', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_sumber_air', 255)->default('');
            $table->integer('jumlah_unit')->nullable();
            $table->integer('pemanfaat_kk')->nullable();
            $table->decimal('rasio', 12, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_sumber_air'], 'uq_can_b82ef2daa2');
        });

        Schema::create('operasional.kesehatan_tenaga_medis', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_tenaga_medis', 255)->default('');
            $table->integer('jumlah')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_tenaga_medis'], 'uq_can_4d49d7f613');
        });

        Schema::create('operasional.pemdes_lembaga_pemerintahan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->integer('jumlah_aparat')->nullable();
            $table->integer('jumlah_perangkat')->nullable();
            $table->integer('anggota_bpd')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_3c2917030b');
        });

        Schema::create('operasional.pemdes_pendidikan_aparat', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('kepala_desa', 255)->nullable();
            $table->string('sekretaris_desa', 255)->nullable();
            $table->string('kaur_pemerintahan', 255)->nullable();
            $table->string('kaur_pembangunan', 255)->nullable();
            $table->string('kaur_keuangan', 255)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_0de039ace3');
        });

        Schema::create('operasional.pendidikan_sekolah', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_sekolah', 255)->default('');
            $table->integer('jumlah_sekolah')->nullable();
            $table->integer('sekolah_negeri')->nullable();
            $table->integer('sekolah_swasta')->nullable();
            $table->integer('sekolah_milik_desa')->nullable();
            $table->integer('pengajar')->nullable();
            $table->integer('siswa')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_sekolah'], 'uq_can_d7f55823f0');
        });

        Schema::create('operasional.sosial_tingkat_pendidikan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('tingkat_pendidikan', 255)->default('');
            $table->integer('laki_laki')->nullable();
            $table->integer('perempuan')->nullable();
            $table->integer('jumlah')->nullable();
            $table->decimal('rasio', 12, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'tingkat_pendidikan'], 'uq_can_d2edcd6679');
        });

        Schema::create('operasional.sosial_adat_istiadat', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('pemangku_adat', 255)->nullable();
            $table->string('kepengurusan_adat', 255)->nullable();
            $table->string('rumah_adat', 255)->nullable();
            $table->string('musyawarah_adat', 255)->nullable();
            $table->string('barang_pusaka', 255)->nullable();
            $table->string('naskah', 255)->nullable();
            $table->string('lainnya', 255)->nullable();
            $table->string('sangsi_adat', 255)->nullable();
            $table->string('upacara_perkawinan', 255)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_8414b90391');
        });

        Schema::create('operasional.sosial_pariwisata', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('jenis_wisata', 255)->default('');
            $table->decimal('luas_m2', 12, 2)->nullable();
            $table->string('pemanfaatan', 255)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'jenis_wisata'], 'uq_can_bbfb916d30');
        });

        Schema::create('operasional.sosial_partisipasi_politik', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->string('pemilihan', 255)->default('');
            $table->string('tingkat_partisipasi', 255)->default('');
            $table->integer('pemilih_perempuan')->nullable();
            $table->integer('pemilih_laki_laki')->nullable();
            $table->integer('jumlah_pemilih')->nullable();
            $table->integer('penggunaan_hak_pilih_perempuan')->nullable();
            $table->integer('penggunaan_hak_pilih_laki_laki')->nullable();
            $table->integer('jumlah_penggunaan_hak_pilih')->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date', 'pemilihan', 'tingkat_partisipasi'], 'uq_can_7c88535009');
        });

        Schema::create('operasional.lahan_hutan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->decimal('milik_negara_ha', 12, 2)->nullable();
            $table->decimal('milik_adat_ha', 12, 2)->nullable();
            $table->decimal('perhutani_ha', 12, 2)->nullable();
            $table->decimal('milik_masyarakat_ha', 12, 2)->nullable();
            $table->decimal('luas_hutan_ha', 12, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_819310ec97');
        });

        Schema::create('operasional.lahan_jenis', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('desa_id');
            $table->string('desa_kode', 32);
            $table->date('snapshot_date');
            $table->decimal('tanah_sawah_ha', 12, 2)->nullable();
            $table->decimal('tanah_kering_ha', 12, 2)->nullable();
            $table->decimal('tanah_basah_ha', 12, 2)->nullable();
            $table->decimal('tanah_perkebunan_ha', 13, 2)->nullable();
            $table->decimal('fasilitas_umum_ha', 13, 2)->nullable();
            $table->decimal('tanah_hutan_ha', 12, 2)->nullable();
            $table->decimal('total_luas_ha', 13, 2)->nullable();
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')->references('id')->on('system.canonical_publication_runs')->onDelete('cascade');
            $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('restrict');
            $table->index('publication_run_id');
            $table->index('desa_id');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
            $table->unique(['publication_run_id', 'desa_kode', 'snapshot_date'], 'uq_can_9616470ceb');
        });

    }

    public function down(): void
    {
        Schema::dropIfExists('operasional.lahan_jenis');
        Schema::dropIfExists('operasional.lahan_hutan');
        Schema::dropIfExists('operasional.sosial_partisipasi_politik');
        Schema::dropIfExists('operasional.sosial_pariwisata');
        Schema::dropIfExists('operasional.sosial_adat_istiadat');
        Schema::dropIfExists('operasional.sosial_tingkat_pendidikan');
        Schema::dropIfExists('operasional.pendidikan_sekolah');
        Schema::dropIfExists('operasional.pemdes_pendidikan_aparat');
        Schema::dropIfExists('operasional.pemdes_lembaga_pemerintahan');
        Schema::dropIfExists('operasional.kesehatan_tenaga_medis');
        Schema::dropIfExists('operasional.kesehatan_sumber_air');
        Schema::dropIfExists('operasional.kesehatan_sanitasi');
        Schema::dropIfExists('operasional.kesehatan_prasarana');
        Schema::dropIfExists('operasional.sosial_tenaga_kerja');
        Schema::dropIfExists('operasional.sosial_penduduk_kk');
        Schema::dropIfExists('operasional.sosial_mata_pencaharian');
        Schema::dropIfExists('operasional.sosial_kesejahteraan');
        Schema::dropIfExists('operasional.pemdes_lembaga_kemasyarakatan');
        Schema::dropIfExists('operasional.pemdes_lembaga_keamanan');
        Schema::dropIfExists('operasional.pemdes_lembaga_ekonomi');
        Schema::dropIfExists('operasional.infrastruktur_transportasi');
        Schema::dropIfExists('operasional.infrastruktur_sampah');
        Schema::dropIfExists('operasional.infrastruktur_irigasi');
        Schema::dropIfExists('operasional.infrastruktur_energi');
        Schema::dropIfExists('operasional.infrastruktur_kantor');
        Schema::dropIfExists('operasional.infrastruktur_air_bersih');
        Schema::dropIfExists('operasional.produksi_tangkapan');
        Schema::dropIfExists('operasional.produksi_tanaman_pangan');
        Schema::dropIfExists('operasional.produksi_peternakan');
        Schema::dropIfExists('operasional.produksi_perkebunan');
        Schema::dropIfExists('operasional.produksi_hasil_hutan');
        Schema::dropIfExists('operasional.produksi_buah');
        Schema::dropIfExists('operasional.produksi_bahan_galian');
        Schema::dropIfExists('operasional.produksi_apotik_hidup');
        Schema::dropIfExists('operasional.produksi_air_tawar');
    }
};
