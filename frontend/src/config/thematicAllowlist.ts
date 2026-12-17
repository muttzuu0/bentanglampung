export interface ThematicDatasetConfig {
  id: string;
  label: string;
  kategori: string;
  colorScale: string;
  type: string;
  endpoint: string;
  temporalField: string;
  flatMetrics?: {id: string, label: string, unit: string}[];
  eavAllowlist?: {id: string, label: string, unit: string}[];
  eavKeyField?: string;
  eavValueField?: string;
}

export const THEMATIC_DATASETS: ThematicDatasetConfig[] = [
  {
    id: "sosial_penduduk_kk",
    label: "Penduduk dan KK",
    kategori: "Kependudukan & Sosial",
    colorScale: "amber",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/statistik_penduduk",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "laki_laki", label: "Laki-Laki", unit: "Jiwa" },
      { id: "perempuan", label: "Perempuan", unit: "Jiwa" },
      { id: "jumlah_penduduk", label: "Jumlah Penduduk", unit: "Jiwa" },
      { id: "jumlah_kk", label: "Jumlah KK", unit: "KK" },
      { id: "kepadatan", label: "Kepadatan", unit: "Jiwa/Km²" }
    ]
  },

  {
    id: "sosial_kesejahteraan",
    label: "Kesejahteraan",
    kategori: "Kependudukan & Sosial",
    colorScale: "blue",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/kesejahteraan",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "pra_sejahtera", label: "Pra Sejahtera", unit: "KK" },
      { id: "sejahtera_1", label: "Sejahtera 1", unit: "KK" },
      { id: "sejahtera_2", label: "Sejahtera 2", unit: "KK" },
      { id: "sejahtera_3", label: "Sejahtera 3", unit: "KK" },
      { id: "sejahtera_3_plus", label: "Sejahtera 3+", unit: "KK" },
      { id: "jumlah", label: "Jumlah Total", unit: "KK" }
    ]
  },
  {
    id: "sosial_mata_pencaharian",
    label: "Mata Pencaharian",
    kategori: "Kependudukan & Sosial",
    colorScale: "green",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/mata_pencaharian",
    temporalField: "tanggal",
    eavKeyField: "mata_pencaharian",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "pertanian", label: "Pertanian", unit: "Orang" },
      { id: "perdagangan", label: "Perdagangan", unit: "Orang" },
      { id: "industri", label: "Industri", unit: "Orang" },
      { id: "jasa", label: "Jasa", unit: "Orang" },
      { id: "lainnya", label: "Lainnya", unit: "Orang" }
    ]
  },
  {
    id: "sosial_tenaga_kerja",
    label: "Tenaga Kerja",
    kategori: "Kependudukan & Sosial",
    colorScale: "cyan",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/tenaga_kerja",
    temporalField: "tanggal",
    eavKeyField: "kategori",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "bekerja", label: "Bekerja", unit: "Orang" },
      { id: "menganggur", label: "Menganggur", unit: "Orang" },
      { id: "sekolah", label: "Sekolah", unit: "Orang" },
      { id: "rumah_tangga", label: "Rumah Tangga", unit: "Orang" }
    ]
  },

  {
    id: "sosial_adat_istiadat",
    label: "Adat Istiadat",
    kategori: "Kependudukan & Sosial",
    colorScale: "purple",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/adat_istiadat",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "pemangku_adat", label: "Pemangku Adat", unit: "Unit" },
      { id: "kepengurusan_adat", label: "Kepengurusan Adat", unit: "Unit" },
      { id: "rumah_adat", label: "Rumah Adat", unit: "Unit" },
      { id: "barang_pusaka", label: "Barang Pusaka", unit: "Unit" },
      { id: "musyawarah_adat", label: "Musyawarah Adat", unit: "Kali/Tahun" }
    ]
  },
  {
    id: "sosial_partisipasi_politik",
    label: "Partisipasi Politik",
    kategori: "Kependudukan & Sosial",
    colorScale: "red",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/partisipasi_politik",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "pemilih_perempuan", label: "Pemilih Perempuan", unit: "Orang" },
      { id: "pemilih_laki_laki", label: "Pemilih Laki-Laki", unit: "Orang" },
      { id: "jumlah_pemilih", label: "Jumlah Pemilih", unit: "Orang" },
      { id: "hak_pilih_perempuan", label: "Penggunaan Hak Pilih Perempuan", unit: "Orang" },
      { id: "hak_pilih_laki_laki", label: "Penggunaan Hak Pilih Laki-Laki", unit: "Orang" },
      { id: "tingkat_partisipasi", label: "Tingkat Partisipasi", unit: "%" }
    ]
  },

  {
    id: "kesehatan_prasarana",
    label: "Kesehatan (Prasarana)",
    kategori: "Kesehatan & Sanitasi",
    colorScale: "emerald",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/fasilitas_kesehatan",
    temporalField: "tanggal",
    eavKeyField: "prasarana",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "puskesmas", label: "Puskesmas", unit: "Unit" },
      { id: "klinik", label: "Klinik", unit: "Unit" },
      { id: "posyandu", label: "Posyandu", unit: "Unit" },
      { id: "apotek", label: "Apotek", unit: "Unit" }
    ]
  },
  {
    id: "kesehatan_tenaga_medis",
    label: "Tenaga Medis",
    kategori: "Kesehatan & Sanitasi",
    colorScale: "emerald",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/tenaga_medis",
    temporalField: "tanggal",
    eavKeyField: "tenaga_medis",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "dokter", label: "Dokter", unit: "Orang" },
      { id: "perawat", label: "Perawat", unit: "Orang" },
      { id: "bidan", label: "Bidan", unit: "Orang" },
      { id: "gizi", label: "Ahli Gizi", unit: "Orang" }
    ]
  },

  {
    id: "kesehatan_air_bersih_fasilitas",
    label: "Air Bersih (Fasilitas)",
    kategori: "Kesehatan & Sanitasi",
    colorScale: "blue",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/sumber_air",
    temporalField: "tanggal",
    eavKeyField: "jenis_fasilitas",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "sumur_pompa", label: "Sumur Pompa", unit: "Unit" },
      { id: "sumur_gali", label: "Sumur Gali", unit: "Unit" },
      { id: "hidran_umum", label: "Hidran Umum", unit: "Unit" },
      { id: "pah", label: "PAH", unit: "Unit" },
      { id: "tangki_air", label: "Tangki Air Bersih", unit: "Unit" }
    ]
  },
  {
    id: "kesehatan_sumber_air_pemanfaat",
    label: "Sumber Air Bersih (Pemanfaat)",
    kategori: "Kesehatan & Sanitasi",
    colorScale: "blue",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/sumber_air",
    temporalField: "tanggal",
    eavKeyField: "jenis_sumber",
    eavValueField: "pemanfaat",
    eavAllowlist: [
      { id: "pdam", label: "PDAM", unit: "KK" },
      { id: "sumur_pribadi", label: "Sumur Pribadi", unit: "KK" },
      { id: "sumber_alam", label: "Sumber Alam", unit: "KK" }
    ]
  },

  {
    id: "kesehatan_sanitasi",
    label: "Sanitasi",
    kategori: "Kesehatan & Sanitasi",
    colorScale: "teal",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/sanitasi",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "sumur_resapan", label: "Sumur Resapan Air Rumah Tangga", unit: "Rumah" },
      { id: "mck_umum", label: "MCK Umum", unit: "Unit" },
      { id: "jamban_keluarga", label: "Jamban Keluarga", unit: "KK" }
    ]
  },
  {
    id: "kesehatan_sampah",
    label: "Sampah",
    kategori: "Kesehatan & Sanitasi",
    colorScale: "teal",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/sanitasi",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "tps", label: "TPS", unit: "Unit" },
      { id: "tpa", label: "TPA", unit: "Unit" },
      { id: "incinerator", label: "Incinerator", unit: "Unit" },
      { id: "gerobak", label: "Gerobak", unit: "Unit" },
      { id: "tong_sampah", label: "Tong Sampah", unit: "Unit" },
      { id: "truk_sampah", label: "Truk Sampah", unit: "Unit" }
    ]
  },

  {
    id: "pendidikan_jenis_sekolah",
    label: "Pendidikan (Jenis Sekolah)",
    kategori: "Pendidikan",
    colorScale: "orange",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/fasilitas_pendidikan",
    temporalField: "tanggal",
    eavKeyField: "jenis_sekolah",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "paud", label: "PAUD / TK", unit: "Unit" },
      { id: "sd", label: "SD", unit: "Unit" },
      { id: "smp", label: "SMP", unit: "Unit" },
      { id: "sma", label: "SMA", unit: "Unit" },
      { id: "smk", label: "SMK", unit: "Unit" }
    ]
  },

  {
    id: "pendidikan_tingkat",
    label: "Tingkat Pendidikan",
    kategori: "Pendidikan",
    colorScale: "orange",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/tingkat_pendidikan",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "tidak_sekolah", label: "Tidak Sekolah", unit: "Orang" },
      { id: "sd", label: "SD", unit: "Orang" },
      { id: "smp", label: "SMP", unit: "Orang" },
      { id: "sma", label: "SMA", unit: "Orang" },
      { id: "diploma", label: "Diploma", unit: "Orang" },
      { id: "s1", label: "S1", unit: "Orang" },
      { id: "s2", label: "S2", unit: "Orang" }
    ]
  },

  {
    id: "ekonomi_tanaman_pangan",
    label: "Tanaman Pangan",
    kategori: "Ekonomi & Produksi",
    colorScale: "lime",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/produksi",
    temporalField: "tanggal",
    eavKeyField: "komoditas",
    eavValueField: "produksi",
    eavAllowlist: [
      { id: "padi", label: "Padi", unit: "Ton" },
      { id: "jagung", label: "Jagung", unit: "Ton" },
      { id: "kacang", label: "Kacang", unit: "Ton" },
      { id: "ubi", label: "Ubi", unit: "Ton" }
    ]
  },
  {
    id: "ekonomi_perkebunan",
    label: "Perkebunan",
    kategori: "Ekonomi & Produksi",
    colorScale: "lime",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/produksi",
    temporalField: "tanggal",
    eavKeyField: "komoditas",
    eavValueField: "produksi",
    eavAllowlist: [
      { id: "kelapa", label: "Kelapa", unit: "Ton" },
      { id: "kopi", label: "Kopi", unit: "Ton" },
      { id: "kakao", label: "Kakao", unit: "Ton" },
      { id: "teh", label: "Teh", unit: "Ton" }
    ]
  },
  {
    id: "ekonomi_buah_buahan",
    label: "Buah-Buahan",
    kategori: "Ekonomi & Produksi",
    colorScale: "lime",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/produksi",
    temporalField: "tanggal",
    eavKeyField: "komoditas",
    eavValueField: "produksi",
    eavAllowlist: [
      { id: "pisang", label: "Pisang", unit: "Ton" },
      { id: "mangga", label: "Mangga", unit: "Ton" },
      { id: "jeruk", label: "Jeruk", unit: "Ton" }
    ]
  },

  {
    id: "ekonomi_peternakan",
    label: "Peternakan",
    kategori: "Ekonomi & Produksi",
    colorScale: "yellow",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/produksi",
    temporalField: "tanggal",
    eavKeyField: "komoditas",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "daging", label: "Daging", unit: "Produksi" },
      { id: "telur", label: "Telur", unit: "Produksi" },
      { id: "susu", label: "Susu", unit: "Produksi" },
      { id: "madu", label: "Madu", unit: "Produksi" }
    ]
  },
  {
    id: "ekonomi_perikanan",
    label: "Hasil Tangkapan",
    kategori: "Ekonomi & Produksi",
    colorScale: "yellow",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/produksi",
    temporalField: "tanggal",
    eavKeyField: "komoditas",
    eavValueField: "produksi",
    eavAllowlist: [
      { id: "ikan_air_tawar", label: "Ikan Air Tawar", unit: "Ton" },
      { id: "ikan_laut", label: "Ikan Laut", unit: "Ton" },
      { id: "udang", label: "Udang", unit: "Ton" }
    ]
  },

  {
    id: "infrastruktur_transportasi",
    label: "Transportasi",
    kategori: "Infrastruktur & Lingkungan",
    colorScale: "slate",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/infrastruktur",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "jalan_baik", label: "Jalan Baik", unit: "KM" },
      { id: "jalan_rusak", label: "Jalan Rusak", unit: "KM" },
      { id: "jalan_total", label: "Jalan Total", unit: "KM" }
    ]
  },
  {
    id: "infrastruktur_irigasi",
    label: "Saluran Irigasi",
    kategori: "Infrastruktur & Lingkungan",
    colorScale: "slate",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/infrastruktur",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "irigasi_primer", label: "Irigasi Primer", unit: "M" },
      { id: "irigasi_sekunder", label: "Irigasi Sekunder", unit: "M" },
      { id: "irigasi_tersier", label: "Irigasi Tersier", unit: "M" }
    ]
  },
  {
    id: "infrastruktur_energi",
    label: "Sumber Energi",
    kategori: "Infrastruktur & Lingkungan",
    colorScale: "slate",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/infrastruktur",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "pln", label: "PLN", unit: "KK" },
      { id: "solar", label: "Solar", unit: "KK" },
      { id: "energi_terbarukan", label: "Energi Terbarukan", unit: "KK" }
    ]
  },

  {
    id: "infrastruktur_apbdesa",
    label: "APBDesa",
    kategori: "Infrastruktur & Lingkungan",
    colorScale: "indigo",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/apbdesa",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "pendapatan_asli", label: "Pendapatan Asli Desa", unit: "Rp" },
      { id: "dana_transfer", label: "Dana Transfer", unit: "Rp" },
      { id: "belanja_pegawai", label: "Belanja Pegawai", unit: "Rp" },
      { id: "belanja_modal", label: "Belanja Modal", unit: "Rp" },
      { id: "total_pendapatan", label: "Total Pendapatan", unit: "Rp" },
      { id: "total_belanja", label: "Total Belanja", unit: "Rp" }
    ]
  },
  {
    id: "infrastruktur_kantor_desa",
    label: "Kantor Desa/Kelurahan",
    kategori: "Infrastruktur & Lingkungan",
    colorScale: "indigo",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/kantor_desa",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "kondisi_kantor", label: "Kondisi Kantor", unit: "Status" },
      { id: "balai_desa", label: "Balai Desa", unit: "Unit" },
      { id: "listrik", label: "Listrik", unit: "Status" },
      { id: "air_bersih", label: "Air Bersih", unit: "Status" },
      { id: "komputer", label: "Komputer", unit: "Unit" },
      { id: "kendaraan_dinas", label: "Kendaraan Dinas", unit: "Unit" }
    ]
  },

  {
    id: "infrastruktur_jenis_tanah",
    label: "Jenis Tanah (Jenis Lahan)",
    kategori: "Infrastruktur & Lingkungan",
    colorScale: "amber",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/jenis_tanah",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "tanah_sawah", label: "Tanah Sawah", unit: "Ha" },
      { id: "tanah_kering", label: "Tanah Kering", unit: "Ha" },
      { id: "tanah_basah", label: "Tanah Basah", unit: "Ha" },
      { id: "tanah_perkebunan", label: "Tanah Perkebunan", unit: "Ha" },
      { id: "fasilitas_umum", label: "Fasilitas Umum", unit: "Ha" },
      { id: "tanah_hutan", label: "Tanah Hutan", unit: "Ha" },
      { id: "total_luas", label: "Total Luas Tanah", unit: "Ha" }
    ]
  },
  {
    id: "infrastruktur_kepemilikan_hutan",
    label: "Kepemilikan Hutan",
    kategori: "Infrastruktur & Lingkungan",
    colorScale: "amber",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/kepemilikan_hutan",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "milik_negara", label: "Milik Negara", unit: "Ha" },
      { id: "milik_adat", label: "Milik Adat Ulayat", unit: "Ha" },
      { id: "perhutani", label: "Perhutani/Instansi Sektoral", unit: "Ha" },
      { id: "milik_masyarakat", label: "Milik Masyarakat Perorangan", unit: "Ha" },
      { id: "luas_hutan", label: "Luas Hutan Total", unit: "Ha" }
    ]
  },

  {
    id: "pemdes_lembaga_pemerintahan",
    label: "Lembaga Pemerintahan",
    kategori: "Administrasi Pemerintahan",
    colorScale: "indigo",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/lembaga_pemerintahan",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "jumlah_aparat", label: "Jumlah Aparat", unit: "Orang" },
      { id: "jumlah_perangkat", label: "Jumlah Perangkat", unit: "Orang" },
      { id: "anggota_bpd", label: "Anggota BPD", unit: "Orang" },
      { id: "pendidikan_kades", label: "Pendidikan Kepala Desa", unit: "Tingkat" },
      { id: "pendidikan_sekdes", label: "Pendidikan Sekretaris Desa", unit: "Tingkat" }
    ]
  },
  {
    id: "pemdes_lembaga_kemasyarakatan",
    label: "Lembaga Kemasyarakatan",
    kategori: "Administrasi Pemerintahan",
    colorScale: "indigo",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/lembaga_kemasyarakatan",
    temporalField: "tanggal",
    eavKeyField: "jenis_lembaga",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "pkk", label: "PKK", unit: "Kelompok" },
      { id: "karang_taruna", label: "Karang Taruna", unit: "Kelompok" },
      { id: "lpmd", label: "LPMD/LPMK", unit: "Kelompok" },
      { id: "rukun_tetangga", label: "Rukun Tetangga (RT)", unit: "Unit" },
      { id: "rukun_warga", label: "Rukun Warga (RW)", unit: "Unit" },
      { id: "organisasi_keagamaan", label: "Organisasi Keagamaan", unit: "Kelompok" }
    ]
  },
  {
    id: "pemdes_lembaga_ekonomi",
    label: "Lembaga Ekonomi",
    kategori: "Administrasi Pemerintahan",
    colorScale: "indigo",
    type: "eav",
    endpoint: "/api/v1/public/gis/tematik/lembaga_ekonomi",
    temporalField: "tanggal",
    eavKeyField: "jenis_lembaga",
    eavValueField: "jumlah",
    eavAllowlist: [
      { id: "bumdes", label: "BUMDes", unit: "Unit" },
      { id: "koperasi", label: "Koperasi Unit Desa", unit: "Unit" },
      { id: "koperasi_simpan_pinjam", label: "Koperasi Simpan Pinjam", unit: "Unit" },
      { id: "kelompok_simpan_pinjam", label: "Kelompok Simpan Pinjam", unit: "Kelompok" },
      { id: "bank_pemerintah", label: "Bank Pemerintah", unit: "Unit" },
      { id: "industri_rumah_tangga", label: "Industri Rumah Tangga", unit: "Unit" }
    ]
  },
  {
    id: "pemdes_lembaga_keamanan",
    label: "Lembaga Keamanan",
    kategori: "Administrasi Pemerintahan",
    colorScale: "indigo",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/lembaga_keamanan",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "anggota_hansip", label: "Anggota Hansip", unit: "Orang" },
      { id: "anggota_satgas", label: "Anggota Satgas", unit: "Orang" },
      { id: "pos_kamling", label: "Pos Kamling", unit: "Unit" },
      { id: "kejadian_kriminal", label: "Kejadian Kriminal", unit: "Kasus/Tahun" },
      { id: "bencana_alam", label: "Bencana Alam", unit: "Kejadian/Tahun" },
      { id: "linmas", label: "Linmas", unit: "Orang" }
    ]
  },
  {
    id: "pemdes_pendidikan_aparat",
    label: "Pendidikan Aparat Desa",
    kategori: "Administrasi Pemerintahan",
    colorScale: "indigo",
    type: "flat",
    endpoint: "/api/v1/public/gis/tematik/pendidikan_aparat",
    temporalField: "tanggal",
    flatMetrics: [
      { id: "kepala_desa", label: "Tingkat Pendidikan Kepala Desa", unit: "Level" },
      { id: "sekretaris_desa", label: "Tingkat Pendidikan Sekretaris Desa", unit: "Level" },
      { id: "kaur_pemerintahan", label: "Kaur Pemerintahan", unit: "Level" },
      { id: "kaur_pembangunan", label: "Kaur Pembangunan", unit: "Level" },
      { id: "kaur_keuangan", label: "Kaur Keuangan", unit: "Level" }
    ]
  }
];
