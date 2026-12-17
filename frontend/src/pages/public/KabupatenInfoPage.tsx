import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router';
import {
  ArrowLeft,
  Map,
  Users,
  Landmark,
  Building2,
  MapPin,
  LogIn,
  AlertCircle,
  RefreshCw,
  Home,
  ChevronRight,
  Compass,
  Mountain,
  Sprout,
  Trees,
  Fish,
  Palmtree,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { ROUTES } from '@/constants/routes';
import { Footer } from '@/components/layout';
import { env } from '@/config/env';
import { useCanonicalRegionSummary } from '@/services';
import { resolveGeographyRouteId } from '@/utils/wilayahResolver';
import { getWilayahLogo } from '@/utils/wilayahLogo';

interface WilayahProfileMeta {
  name: string;
  type: string;
  theme: string;
  accent: string;
  description: string;
  sejarah?: string;
  potensi: {
    pertanian: string;
    perkebunan: string;
    perikanan: string;
    pariwisata: string;
  };
  geografis: {
    letak: string;
    topografi: string;
    batas: {
      utara: string;
      selatan: string;
      barat: string;
      timur: string;
    };
  };
}

const WILAYAH_EDITORIAL: Record<string, WilayahProfileMeta> = {
  lampung: {
    name: 'Provinsi Lampung',
    type: 'Provinsi',
    theme: 'from-amber-600 via-blue-900 to-indigo-950',
    accent: 'bg-amber-500',
    description:
      'Provinsi Lampung terletak di ujung paling selatan Pulau Sumatera dengan ibu kota di Kota Bandar Lampung. Merupakan pintu gerbang utama geopolitik dan logistik yang menghubungkan Pulau Sumatera dan Pulau Jawa melalui Selat Sunda.',
    sejarah:
      'Provinsi Lampung dibentuk pada tanggal 18 Maret 1964 berdasarkan Undang-Undang Nomor 14 Tahun 1964, mekar dari Provinsi Sumatera Selatan. Wilayah ini kaya akan warisan adat budaya Saibatin dan Pepadun dengan semboyan Sang Bumi Ruwa Jurai.',
    potensi: {
      pertanian: 'Sentra produksi padi, ubi kayu (singkong), jagung hibrida, dan hortikultura penopang pangan nasional.',
      perkebunan: 'Komoditas ekspor unggulan Kopi Robusta Lampung, lada hitam, kelapa sawit, karet, tebu, dan kakao.',
      perikanan: 'Tambak udang vaname intensif, perikanan tangkap Samudra Hindia dan Selat Sunda, serta budidaya laut Teluk Lampung.',
      pariwisata: 'Taman Nasional Way Kambas (konservasi gajah), TNBBS, surfing internasional Krui, dan gugusan pulau tropis Pahawang.',
    },
    geografis: {
      letak: 'Berada di antara 3°45′ – 6°00′ Lintang Selatan dan 103°40′ – 105°50′ Bujur Timur di ujung selatan Sumatera.',
      topografi: 'Bentang alam memadukan dataran rendah dan rawa aluvial di timur, dataran subur di tengah, serta jajaran pegunungan Bukit Barisan di barat.',
      batas: {
        utara: 'Provinsi Sumatera Selatan dan Provinsi Bengkulu',
        selatan: 'Selat Sunda (penghubung ke Provinsi Banten)',
        barat: 'Samudra Hindia',
        timur: 'Laut Jawa',
      },
    },
  },
  bandarlampung: {
    name: 'Kota Bandar Lampung',
    type: 'Kota',
    theme: 'from-blue-600 to-slate-900',
    accent: 'bg-blue-500',
    description:
      'Pusat pemerintahan, perdagangan, jasa, dan pendidikan Provinsi Lampung. Merupakan kota metropolitan terbesar dan terpadat di Lampung yang berada di tepi Teluk Lampung.',
    sejarah:
      'Terbentuk dari penggabungan kota kembar Tanjungkarang dan Telukbetung pada tahun 1982. Sebagai etalase kemajuan Lampung, kota ini memadukan kawasan pesisir maritim dengan kawasan perbukitan yang asri.',
    potensi: {
      pertanian: 'Pertanian perkotaan (urban farming), budidaya tanaman hias, dan hortikultura pekarangan produktif.',
      perkebunan: 'Pusat pengolahan industri hilir kopi, lada bubuk kemasan, dan komoditas rempah khas Lampung.',
      perikanan: 'Pendaratan ikan Pelabuhan Perikanan Pantai Lempasing, olahan hasil laut (ikan asin, kerupuk, kemplang).',
      pariwisata: 'Wisata bahari Pantai Mutun & Pasir Putih, wisata bukit perbukitan (Teropong Kota), dan wisata belanja kuliner kemplang.',
    },
    geografis: {
      letak: 'Berada di ujung selatan Pulau Sumatera di teluk alami Teluk Lampung (5°25′ LS, 105°15′ BT).',
      topografi: 'Wilayah pesisir pantai teluk yang berpadu dengan kawasan perbukitan bergelombang (0 – 500 mdpl).',
      batas: {
        utara: 'Kabupaten Lampung Selatan dan Kabupaten Pesawaran',
        selatan: 'Teluk Lampung',
        barat: 'Kabupaten Pesawaran',
        timur: 'Kabupaten Lampung Selatan',
      },
    },
  },
  metro: {
    name: 'Kota Metro',
    type: 'Kota',
    theme: 'from-emerald-600 to-teal-900',
    accent: 'bg-emerald-500',
    description:
      'Kota pendidikan dan perdagangan di jantung Lampung. Dikenal dengan tata ruang kotanya yang terencana dan rapi sejak zaman kolonisasi.',
    sejarah:
      'Awalnya didirikan sebagai pusat kolonisasi Belanda pada tahun 1936 dengan nama Trimurjo. Kini Kota Metro telah berkembang menjadi pusat pendidikan unggulan (Kota Pendidikan) di Provinsi Lampung.',
    potensi: {
      pertanian: 'Pertanian sawah intensif beririgasi teknis teratur, padi varietas unggul, dan sayuran organik.',
      perkebunan: 'Sentra agribisnis perkotaan, tanaman buah-buahan terpadu, dan pembibitan tanaman hortikultura.',
      perikanan: 'Budidaya perikanan air tawar kolam intensif (ikan mas, nila, lele, patin).',
      pariwisata: 'Wisata edukasi, agrowisata perkotaan, cagar budaya peninggalan kolonisasi, dan ruang terbuka hijau Taman Merdeka.',
    },
    geografis: {
      letak: 'Terletak di dataran tengah Lampung, sekitar 45 km timur laut Bandar Lampung (5°07′ LS, 105°18′ BT).',
      topografi: 'Dataran landai yang subur dengan ketinggian rata-rata 30 – 60 mdpl.',
      batas: {
        utara: 'Kabupaten Lampung Tengah',
        selatan: 'Kabupaten Lampung Timur',
        barat: 'Kabupaten Lampung Tengah',
        timur: 'Kabupaten Lampung Timur',
      },
    },
  },
  lampungselatan: {
    name: 'Kabupaten Lampung Selatan',
    type: 'Kabupaten',
    theme: 'from-red-600 to-rose-900',
    accent: 'bg-red-500',
    description:
      'Gerbang utama Pulau Sumatera dari Jawa dengan Pelabuhan Penyeberangan Bakauheni. Memiliki garis pantai yang panjang serta kawasan vulkanik Gunung Rajabasa.',
    sejarah:
      'Terbentuk pada tahun 1959 seiring pembentukan Provinsi Lampung. Memiliki posisi geopolitik yang sangat strategis sebagai simpul logistik nasional penghubung lintas Jawa-Sumatera.',
    potensi: {
      pertanian: 'Padi sawah dataran pesisir, jagung hibrida, semangka, dan pisang kepok unggul.',
      perkebunan: 'Perkebunan kelapa dalam, kakao, karet, cengkeh, dan kelapa sawit.',
      perikanan: 'Perikanan tangkap Selat Sunda, tambak udang pesisir, dan budidaya rumput laut.',
      pariwisata: 'Wisata pantai eksotis Kalianda, Pantai Marina, pemandian air panas Way Belerang, dan panorama Gunung Rajabasa.',
    },
    geografis: {
      letak: 'Ujung paling selatan Pulau Sumatera menghadap Selat Sunda (5°27′ – 5°56′ LS, 105°14′ – 105°45′ BT).',
      topografi: 'Pesisir pantai panjang, dataran aluvial, hingga perbukitan dan kerucut vulkanik Gunung Rajabasa (1.281 mdpl).',
      batas: {
        utara: 'Kabupaten Lampung Timur dan Kabupaten Lampung Tengah',
        selatan: 'Selat Sunda',
        barat: 'Kabupaten Pesawaran dan Kota Bandar Lampung',
        timur: 'Laut Jawa',
      },
    },
  },
  lampungtengah: {
    name: 'Kabupaten Lampung Tengah',
    type: 'Kabupaten',
    theme: 'from-amber-600 to-yellow-900',
    accent: 'bg-amber-500',
    description:
      'Kabupaten agraris di jantung Lampung dengan wilayah luas dan populasi besar. Berfungsi sebagai lumbung pangan dan pusat agroindustri utama provinsi.',
    sejarah:
      'Merupakan kabupaten induk yang melahirkan berbagai daerah pemekaran. Lampung Tengah menjadi tulang punggung produksi pangan nasional dengan pertanian padi, singkong, dan peternakan sapi potong terpadu.',
    potensi: {
      pertanian: 'Sentra utama padi sawah, ubi kayu (singkong) bahan baku tepung tapioka, dan jagung.',
      perkebunan: 'Perkebunan kelapa sawit, karet, tebu untuk industri gula rafinasi, dan nanas tropis.',
      perikanan: 'Budidaya perikanan air tawar kolam rakyat dan perairan Daerah Aliran Sungai (DAS) Way Seputih.',
      pariwisata: 'Danau Tirta Gangga Seputih Banyak, wisata agrowisata nanas, dan pesona alam Bukit Kopiah Mas.',
    },
    geografis: {
      letak: 'Wilayah pedalaman tengah Lampung (4°30′ – 5°15′ LS, 104°35′ – 105°50′ BT).',
      topografi: 'Dataran aluvial subur bergelombang landai dengan ketinggian 25 – 200 mdpl.',
      batas: {
        utara: 'Kabupaten Lampung Utara dan Kabupaten Tulang Bawang',
        selatan: 'Kabupaten Pesawaran dan Kabupaten Pringsewu',
        barat: 'Kabupaten Lampung Barat dan Kabupaten Tanggamus',
        timur: 'Kabupaten Lampung Timur',
      },
    },
  },
  lampungtimur: {
    name: 'Kabupaten Lampung Timur',
    type: 'Kabupaten',
    theme: 'from-teal-600 to-emerald-900',
    accent: 'bg-teal-500',
    description:
      'Kabupaten di pesisir timur yang terkenal dengan ekosistem hutan hujan tropis Taman Nasional Way Kambas, pusat konservasi Gajah Sumatera dan Badak Sumatera.',
    sejarah:
      'Dimekarkan dari Kabupaten Lampung Tengah pada tahun 1999. Memiliki kekayaan keanekaragaman hayati tingkat dunia serta pesisir timur yang produktif untuk perikanan laut.',
    potensi: {
      pertanian: 'Lumbung jagung terbesar di Lampung, padi sawah, singkong, dan kacang tanah.',
      perkebunan: 'Kelapa dalam, kelapa sawit, karet, lada, dan kakao rakyat.',
      perikanan: 'Sentra perikanan laut pesisir timur, tambak udang vaname dan bandeng Labuhan Maringgai.',
      pariwisata: 'Taman Nasional Way Kambas (Pusat Konservasi Gajah), Danau Way Jepara, dan ekowisata mangrove pesisir.',
    },
    geografis: {
      letak: 'Pesisir timur Provinsi Lampung menghadap Laut Jawa (4°37′ – 5°37′ LS, 105°33′ – 106°01′ BT).',
      topografi: 'Dataran rendah pantai dan rawa gambut di timur hingga dataran landai subur di barat (0 – 100 mdpl).',
      batas: {
        utara: 'Kabupaten Tulang Bawang',
        selatan: 'Kabupaten Lampung Selatan',
        barat: 'Kabupaten Lampung Tengah dan Kota Metro',
        timur: 'Laut Jawa',
      },
    },
  },
  lampungutara: {
    name: 'Kabupaten Lampung Utara',
    type: 'Kabupaten',
    theme: 'from-orange-600 to-amber-900',
    accent: 'bg-orange-500',
    description:
      'Salah satu kabupaten tertua di Lampung beribu kota di Kotabumi, berjuluk Bumi Ragem Tunas Lampung yang kaya akan akar budaya adat Pepadun.',
    sejarah:
      'Berdiri sebelum kemerdekaan dan menjadi kabupaten induk bagi wilayah utara Lampung. Memiliki sejarah panjang perkebunan lada hitam (black pepper) yang terkenal secara historis.',
    potensi: {
      pertanian: 'Padi sawah irigasi, jagung, kedelai, dan ketela pohon.',
      perkebunan: 'Lada hitam khas Lampung, kelapa sawit, karet, dan tebu.',
      perikanan: 'Perikanan perairan umum daratan, keramba air tawar di aliran Way Rarem dan Way Abung.',
      pariwisata: 'Bendungan Way Rarem, Bendungan Tirta Sinta, Curup Selampung, dan wisata budaya Sesat Agung.',
    },
    geografis: {
      letak: 'Koridor utara-tengah Lampung di sepanjang Jalan Lintas Sumatera (4°39′ – 5°06′ LS, 104°40′ – 105°09′ BT).',
      topografi: 'Dataran bergelombang sedang hingga perbukitan kaki Bukit Barisan (25 – 400 mdpl).',
      batas: {
        utara: 'Kabupaten Way Kanan dan Kabupaten Tulang Bawang Barat',
        selatan: 'Kabupaten Lampung Tengah',
        barat: 'Kabupaten Lampung Barat',
        timur: 'Kabupaten Tulang Bawang Barat',
      },
    },
  },
  lampungbarat: {
    name: 'Kabupaten Lampung Barat',
    type: 'Kabupaten',
    theme: 'from-green-700 to-emerald-900',
    accent: 'bg-green-600',
    description:
      'Daerah dataran tinggi dan pegunungan vulkanik sejuk, sentra penghasil Kopi Robusta Lampung terbaik serta bentang alam Taman Nasional Bukit Barisan Selatan.',
    sejarah:
      'Dibentuk pada tahun 1991 dari pemekaran Kabupaten Lampung Utara. Terkenal dengan pesona Danau Ranau dan lanskap geotermal lembah Suoh yang spektakuler.',
    potensi: {
      pertanian: 'Sentra sayuran dataran tinggi (kubis, tomat, cabai, kentang) dan hortikultura buah alpukat.',
      perkebunan: 'Sentra utama Kopi Robusta Lampung bersertifikasi indikasi geografis, kayu manis, dan cengkeh.',
      perikanan: 'Perikanan air tawar Danau Ranau (mujair, nila) dan budidaya kolam air deras pegunungan.',
      pariwisata: 'Danau Ranau, kawasan geotermal Kawah Keramikan Suoh, Temiangan Hill, dan agrowisata kebun kopi.',
    },
    geografis: {
      letak: 'Dataran tinggi barat Lampung di jajaran pegunungan Bukit Barisan (4°50′ – 5°15′ LS, 104°00′ – 104°30′ BT).',
      topografi: 'Pegunungan vulkanik dan dataran tinggi berbukit terjal dengan ketinggian 500 – 2.000 mdpl.',
      batas: {
        utara: 'Provinsi Sumatera Selatan (Kabupaten OKU Selatan)',
        selatan: 'Kabupaten Pesisir Barat',
        barat: 'Kabupaten Pesisir Barat',
        timur: 'Kabupaten Lampung Utara dan Kabupaten Tanggamus',
      },
    },
  },
  tanggamus: {
    name: 'Kabupaten Tanggamus',
    type: 'Kabupaten',
    theme: 'from-sky-600 to-blue-900',
    accent: 'bg-sky-500',
    description:
      'Terletak di pesisir Teluk Semaka yang melengkung indah berpadu dengan Gunung Tanggamus yang menjulang megah. Kaya akan hasil laut dan perkebunan.',
    sejarah:
      'Dimekarkan dari Kabupaten Lampung Selatan pada tahun 1997. Diberi nama dari kemegahan Gunung Tanggamus, memiliki perpaduan unik antara pesisir bahari dan dataran tinggi hortikultura.',
    potensi: {
      pertanian: 'Padi sawah dataran pesisir, sayuran dataran tinggi Gisting, dan pisang mas mascot.',
      perkebunan: 'Kopi robusta lereng Gunung Tanggamus, kakao, cengkeh, lada, dan kelapa.',
      perikanan: 'Perikanan tangkap laut Teluk Semaka, budidaya ikan kerapu, dan tambak udang.',
      pariwisata: 'Wisata lumba-lumba Teluk Kiluan, Pantai Gigi Hiu (Pegadungan), Air Terjun Way Lalaan, dan Gunung Tanggamus.',
    },
    geografis: {
      letak: 'Pesisir barat daya menghadap Teluk Semaka dan Samudra Hindia (5°15′ – 5°45′ LS, 104°15′ – 105°00′ BT).',
      topografi: 'Pesisir teluk pantai dalam, dataran landai, dan jajaran pegunungan dengan puncak Gunung Tanggamus (2.102 mdpl).',
      batas: {
        utara: 'Kabupaten Lampung Barat dan Kabupaten Lampung Tengah',
        selatan: 'Samudra Hindia',
        barat: 'Kabupaten Pesisir Barat',
        timur: 'Kabupaten Pringsewu dan Kabupaten Pesawaran',
      },
    },
  },
  tulangbawang: {
    name: 'Kabupaten Tulang Bawang',
    type: 'Kabupaten',
    theme: 'from-cyan-600 to-sky-900',
    accent: 'bg-cyan-500',
    description:
      'Wilayah perairan sungai besar dan sentra pertambakan budidaya perikanan air tawar serta payau yang terkenal dengan sejarah Kerajaan Tulang Bawang.',
    sejarah:
      'Dimekarkan pada tahun 1997 dari Kabupaten Lampung Utara. Mengakar kuat pada peradaban Kerajaan Tulang Bawang di sepanjang aliran sungai Way Tulang Bawang.',
    potensi: {
      pertanian: 'Padi pasang surut dan rawa lebak sungai, jagung, dan singkong.',
      perkebunan: 'Perkebunan tebu industri dan kelapa sawit skala besar.',
      perikanan: 'Sentra pertambakan udang vaname (Dipasena dan Bratasena) serta perikanan sungai (ikan baung, patin).',
      pariwisata: 'Cagar budaya Tangga Raja Menggala, Candi Cakat Raya, dan susur sungai Way Tulang Bawang.',
    },
    geografis: {
      letak: 'Dataran aluvial timur laut Provinsi Lampung (4°05′ – 4°45′ LS, 105°05′ – 105°55′ BT).',
      topografi: 'Dataran rendah landai, rawa pasang surut, dan dataran sungai dengan ketinggian 0 – 50 mdpl.',
      batas: {
        utara: 'Kabupaten Mesuji',
        selatan: 'Kabupaten Lampung Tengah dan Kabupaten Lampung Timur',
        barat: 'Kabupaten Tulang Bawang Barat',
        timur: 'Laut Jawa',
      },
    },
  },
  waykanan: {
    name: 'Kabupaten Way Kanan',
    type: 'Kabupaten',
    theme: 'from-slate-700 to-zinc-900',
    accent: 'bg-slate-600',
    description:
      'Berbatasan langsung dengan Provinsi Sumatera Selatan, berjuluk Bumi Ramik Ragom yang kaya akan perkebunan karet, sawit, dan air terjun alami.',
    sejarah:
      'Dimekarkan pada tahun 1999 dari Kabupaten Lampung Utara, terletak strategis di koridor Jalan Lintas Tengah Sumatera dengan banyak aliran sungai jernih.',
    potensi: {
      pertanian: 'Padi sawah irigasi, jagung, ubi kayu, dan peternakan sapi potong.',
      perkebunan: 'Sentra perkebunan karet alam, kelapa sawit, dan tebu.',
      perikanan: 'Perikanan air tawar di aliran DAS Way Kanan, Way Umpu, dan Way Besai.',
      pariwisata: 'Wisata alam Curup Gangsa, Curup Kereta, arung jeram Way Umpu, dan kampung tua Kembahang.',
    },
    geografis: {
      letak: 'Ujung barat laut Provinsi Lampung (4°12′ – 4°58′ LS, 104°17′ – 105°05′ BT).',
      topografi: 'Dataran rendah bergelombang di timur hingga perbukitan kaki pegunungan di barat (30 – 300 mdpl).',
      batas: {
        utara: 'Provinsi Sumatera Selatan (Kabupaten OKU Timur & OKI)',
        selatan: 'Kabupaten Lampung Utara',
        barat: 'Kabupaten Lampung Barat',
        timur: 'Kabupaten Tulang Bawang Barat',
      },
    },
  },
  mesuji: {
    name: 'Kabupaten Mesuji',
    type: 'Kabupaten',
    theme: 'from-lime-600 to-green-900',
    accent: 'bg-lime-500',
    description:
      'Kabupaten perbatasan paling utara Lampung dengan dominasi kawasan lahan basah rawa dan perkebunan kelapa sawit yang luas serta produktif.',
    sejarah:
      'Dimekarkan dari Kabupaten Tulang Bawang pada tahun 2008. Wilayah ini berkembang pesat berbasis agribisnis kelapa sawit dan komoditas perkebunan.',
    potensi: {
      pertanian: 'Padi sawah pasang surut rawa, jagung, dan tanaman pangan palawija.',
      perkebunan: 'Sentra utama kelapa sawit terpadu pabrik kelapa sawit (PKS) dan karet.',
      perikanan: 'Perikanan air tawar perairan rawa dan sungai (ikan gabus, patin, baung, lele).',
      pariwisata: 'Taman Keanekaragaman Hayati (Taman Kehati) Mesuji dan wisata susur Sungai Mesuji.',
    },
    geografis: {
      letak: 'Ujung timur laut Provinsi Lampung berbatasan dengan Sumsel (3°50′ – 4°20′ LS, 105°10′ – 105°50′ BT).',
      topografi: 'Dataran rendah landai yang didominasi bentang rawa aluvial dengan ketinggian 5 – 25 mdpl.',
      batas: {
        utara: 'Provinsi Sumatera Selatan (Kabupaten Ogan Komering Ilir)',
        selatan: 'Kabupaten Tulang Bawang',
        barat: 'Kabupaten Tulang Bawang Barat',
        timur: 'Laut Jawa',
      },
    },
  },
  pesawaran: {
    name: 'Kabupaten Pesawaran',
    type: 'Kabupaten',
    theme: 'from-cyan-500 to-blue-900',
    accent: 'bg-cyan-400',
    description:
      'Kawasan pesisir eksotis dengan gugusan kepulauan tropis di Teluk Lampung seperti Pulau Pahawang, dipadukan dengan sentra perkebunan kakao yang subur.',
    sejarah:
      'Dimekarkan dari Kabupaten Lampung Selatan pada tahun 2007. Dikenal luas sebagai destinasi wisata bahari unggulan berkelas internasional di Teluk Lampung.',
    potensi: {
      pertanian: 'Padi sawah lembah perbukitan, tanaman buah durian, dan pisang.',
      perkebunan: 'Sentra komoditas kakao (cokelat) unggulan, cengkeh, kelapa, dan karet.',
      perikanan: 'Budidaya laut kerapu, budidaya mutiara, dan perikanan tangkap perairan Teluk Lampung.',
      pariwisata: 'Pulau Pahawang, Pulau Kelagian, Pantai Sari Ringgit, Pulau Tegal Mas, dan Air Terjun Betung.',
    },
    geografis: {
      letak: 'Mengelilingi Teluk Lampung di barat daya (5°10′ – 5°40′ LS, 105°00′ – 105°25′ BT).',
      topografi: 'Membentang dari pesisir pantai pulau tropis hingga lereng Gunung Pesawaran dan Gunung Ratai (0 – 1.680 mdpl).',
      batas: {
        utara: 'Kabupaten Lampung Tengah',
        selatan: 'Teluk Lampung dan Selat Sunda',
        barat: 'Kabupaten Tanggamus dan Kabupaten Pringsewu',
        timur: 'Kota Bandar Lampung dan Kabupaten Lampung Selatan',
      },
    },
  },
  pringsewu: {
    name: 'Kabupaten Pringsewu',
    type: 'Kabupaten',
    theme: 'from-indigo-600 to-violet-900',
    accent: 'bg-indigo-500',
    description:
      'Kota transit dan sentra perdagangan yang padat, dinamis, serta dikenal dengan kerukunan masyarakat dan julukan kota seribu bambu.',
    sejarah:
      'Dimekarkan dari Kabupaten Tanggamus pada tahun 2008. Berkembang pesat menjadi simpul ekonomi, jasa, dan pendidikan yang strategis di lintas barat Lampung.',
    potensi: {
      pertanian: 'Pertanian sawah intensif irigasi teknis teratur, padi, palawija, dan budidaya jamur tiram.',
      perkebunan: 'Kakao rakyat, kelapa, dan kerajinan bambu bernilai ekonomi tinggi.',
      perikanan: 'Sentra budidaya ikan air tawar kolam air tenang (gurame, mas, nila, lele) di Pagelaran.',
      pariwisata: 'Bukit Talang Indah, Lembah Akasia, sentra kerajinan kain tapis, dan Bendungan Way Sekampung.',
    },
    geografis: {
      letak: 'Wilayah barat daya Bandar Lampung pada simpul jalan lintas barat Sumatera (5°15′ – 5°35′ LS, 104°50′ – 105°08′ BT).',
      topografi: 'Dataran bergelombang sedang dengan persawahan subur diapit perbukitan (50 – 400 mdpl).',
      batas: {
        utara: 'Kabupaten Lampung Tengah',
        selatan: 'Kabupaten Tanggamus dan Kabupaten Pesawaran',
        barat: 'Kabupaten Tanggamus',
        timur: 'Kabupaten Pesawaran',
      },
    },
  },
  tulangbawangbarat: {
    name: 'Kabupaten Tulang Bawang Barat',
    type: 'Kabupaten',
    theme: 'from-fuchsia-600 to-purple-900',
    accent: 'bg-fuchsia-500',
    description:
      'Dikenal luas berkat visi arsitektur ruang publik yang ikonik, ramah lingkungan, dan sarat filosofi seni budaya di bawah jenama Tubaba.',
    sejarah:
      'Dimekarkan dari Kabupaten Tulang Bawang pada tahun 2008. Mengalami transformasi lanskap budaya melalui arsitektur vernakular modern seperti Islamic Center Tubaba.',
    potensi: {
      pertanian: 'Padi sawah tadah hujan dan lebak, jagung hibrida, dan ubi kayu.',
      perkebunan: 'Perkebunan karet alam dan kelapa sawit rakyat serta swasta.',
      perikanan: 'Budidaya ikan air tawar kolam tanah dan perairan alami Sungai Way Kiri.',
      pariwisata: 'Kompleks Islamic Center Tubaba (Masjid 99 Cahaya), Patung Empat Marga, dan kawasan budaya Uluan Nughik.',
    },
    geografis: {
      letak: 'Bagian utara-tengah Lampung (4°20′ – 4°50′ LS, 105°00′ – 105°25′ BT).',
      topografi: 'Dataran rendah bergelombang lemah hingga landai dengan ketinggian 20 – 75 mdpl.',
      batas: {
        utara: 'Kabupaten Mesuji dan Provinsi Sumatera Selatan (OKI)',
        selatan: 'Kabupaten Lampung Tengah',
        barat: 'Kabupaten Way Kanan dan Kabupaten Lampung Utara',
        timur: 'Kabupaten Tulang Bawang',
      },
    },
  },
  pesisirbarat: {
    name: 'Kabupaten Pesisir Barat',
    type: 'Kabupaten',
    theme: 'from-sky-500 to-blue-900',
    accent: 'bg-sky-400',
    description:
      'Berhadapan langsung dengan Samudra Hindia, destinasi selancar internasional di Pantai Tanjung Setia (Krui) dan sentra penghasil getah damar mata kucing.',
    sejarah:
      'Dimekarkan dari Kabupaten Lampung Barat pada tahun 2012 sebagai kabupaten termuda di Provinsi Lampung dengan garis pesisir terpanjang di pesisir barat Sumatera.',
    potensi: {
      pertanian: 'Padi sawah pesisir, palawija, dan tanaman buah lokal.',
      perkebunan: 'Sentra getah Damar Mata Kucing (Repong Damar) bernilai ekspor tinggi, kelapa dalam, cengkeh, dan kopi.',
      perikanan: 'Sentra perikanan laut Samudra Hindia (tuna sirip kuning, marlin, tongkol, lobster laut).',
      pariwisata: 'Destinasi selancar Pantai Tanjung Setia (Krui Pro WSL), Pantai Labuhan Jukung, Pulau Pisang, dan kawasan TNBBS.',
    },
    geografis: {
      letak: 'Pesisir barat terluar Pulau Sumatera menghadap Samudra Hindia (4°50′ – 5°40′ LS, 103°35′ – 104°15′ BT).',
      topografi: 'Jalur pesisir sempit yang langsung berbatasan dengan jajaran tebing dan perbukitan TNBBS (0 – 1.200 mdpl).',
      batas: {
        utara: 'Provinsi Bengkulu (Kabupaten Kaur)',
        selatan: 'Samudra Hindia',
        barat: 'Samudra Hindia',
        timur: 'Kabupaten Lampung Barat dan Kabupaten Tanggamus',
      },
    },
  },
};

export function KabupatenInfoPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const isCanonical = env.PETA_WILAYAH_CANONICAL_ENABLED;
  const resolvedIdentity = useMemo(() => resolveGeographyRouteId(id), [id]);

  const queryLevel = resolvedIdentity?.level || 'auto';
  const queryIdentifier = resolvedIdentity?.queryIdentifier;

  const {
    data: canonicalSummary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    error: summaryError,
    refetch: refetchSummary,
  } = useCanonicalRegionSummary(queryLevel, queryIdentifier, {
    enabled: isCanonical && Boolean(queryIdentifier),
  });

  const geo = canonicalSummary?.geography;
  const metrics = canonicalSummary?.metrics;

  const effectiveLevel = geo?.level || (resolvedIdentity?.level !== 'auto' ? resolvedIdentity?.level : 'kabupaten');
  const presentationSlug = resolvedIdentity?.presentationSlug || 'lampungtengah';
  const editorial = WILAYAH_EDITORIAL[presentationSlug] || (effectiveLevel === 'provinsi' ? WILAYAH_EDITORIAL.lampung : null);

  const [imageError, setImageError] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [id]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleBackToMap = () => {
    const previousState = location.state?.previousMapState;
    if (previousState) {
      navigate(ROUTES.PETA_WILAYAH, { state: { restoreMapState: previousState } });
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(ROUTES.PETA_WILAYAH);
    }
  };

  if (!resolvedIdentity || (!editorial && !canonicalSummary && !isSummaryLoading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">Wilayah Tidak Ditemukan</h1>
        <p className="text-slate-500 mb-6 text-sm text-center max-w-md">
          Pengenal wilayah "{id}" tidak terdaftar dalam master data geografis BENTANG Lampung.
        </p>
        <button
          onClick={handleBackToMap}
          className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-600/20 flex items-center gap-2 text-sm"
        >
          <ArrowLeft size={16} /> Kembali ke Peta
        </button>
      </div>
    );
  }

  if (isCanonical && isSummaryError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-6">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl border border-red-100 text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Gagal Memuat Ringkasan Wilayah</h2>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            {summaryError instanceof Error
              ? summaryError.message
              : 'Terjadi kendala saat menghubungkan ke layanan data geografis.'}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => refetchSummary()}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition flex items-center gap-2"
            >
              <RefreshCw size={16} /> Coba Lagi
            </button>
            <button
              onClick={handleBackToMap}
              className="bg-slate-100 text-slate-700 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-200 transition"
            >
              Kembali ke Peta
            </button>
          </div>
        </div>
      </div>
    );
  }

  const badgeLevel = (() => {
    switch (effectiveLevel) {
      case 'provinsi':
        return 'Provinsi';
      case 'kabupaten':
        return geo?.tipe || editorial?.type || 'Kabupaten';
      case 'kecamatan':
        return 'Kecamatan';
      case 'desa':
        return geo?.tipe || 'Desa';
      default:
        return 'Wilayah';
    }
  })();

  const regionName =
    effectiveLevel === 'provinsi'
      ? 'Provinsi Lampung'
      : geo?.nama || editorial?.name || id || 'Wilayah Lampung';

  const dynamicSubtitle = (() => {
    const h = geo?.hierarchy;
    const tipe =
      geo?.tipe ||
      (effectiveLevel === 'kabupaten'
        ? editorial?.type || 'Kabupaten'
        : effectiveLevel === 'kecamatan'
        ? 'Kecamatan'
        : effectiveLevel === 'desa'
        ? 'Desa'
        : 'Provinsi');

    if (effectiveLevel === 'desa') {
      const parentKec = h?.kecamatan_nama ? `Kecamatan ${h.kecamatan_nama}` : '';
      const parentKab = h?.kabupaten_nama ? `${h.kabupaten_nama}` : '';
      const parents = [parentKec, parentKab].filter(Boolean).join(', ');
      return parents ? `${tipe} dalam ${parents}` : `${tipe} di Provinsi Lampung`;
    }
    if (effectiveLevel === 'kecamatan') {
      const parentKab = h?.kabupaten_nama || 'Provinsi Lampung';
      return `Kecamatan dalam ${parentKab}`;
    }
    if (effectiveLevel === 'kabupaten') {
      const prov = h?.provinsi_nama ? `Provinsi ${h.provinsi_nama}` : 'Provinsi Lampung';
      return `${tipe} dalam ${prov}`;
    }
    return 'Provinsi dalam Negara Kesatuan Republik Indonesia';
  })();

  const breadcrumbItems = (() => {
    const h = geo?.hierarchy;
    const items: Array<{ label: string; route?: string }> = [
      { label: 'Provinsi Lampung', route: '/wilayah/lampung' },
    ];

    if (effectiveLevel === 'provinsi') {
      return [{ label: 'Provinsi Lampung' }];
    }

    if (effectiveLevel === 'kabupaten') {
      items.push({ label: regionName });
    } else if (effectiveLevel === 'kecamatan') {
      if (h?.kabupaten_nama) {
        items.push({
          label: h.kabupaten_nama,
          route: h.kabupaten_kode ? `/wilayah/${h.kabupaten_kode}` : undefined,
        });
      }
      items.push({ label: `Kec. ${regionName}` });
    } else if (effectiveLevel === 'desa') {
      if (h?.kabupaten_nama) {
        items.push({
          label: h.kabupaten_nama,
          route: h.kabupaten_kode ? `/wilayah/${h.kabupaten_kode}` : undefined,
        });
      }
      if (h?.kecamatan_nama) {
        items.push({
          label: `Kec. ${h.kecamatan_nama}`,
          route: h.kecamatan_kode ? `/wilayah/${h.kecamatan_kode}` : undefined,
        });
      }
      items.push({ label: regionName });
    }
    return items;
  })();

  const areaFormatted =
    geo?.administrative_area_km2 != null
      ? `${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
          geo.administrative_area_km2
        )} km²`
      : 'Tidak tersedia';

  const populationVal = metrics?.total_penduduk?.value;
  const populationFormatted =
    populationVal != null
      ? `${new Intl.NumberFormat('id-ID').format(populationVal)} jiwa`
      : 'Tidak tersedia';

  const kkVal = metrics?.total_kk?.value;
  const kkFormatted =
    kkVal != null ? `${new Intl.NumberFormat('id-ID').format(kkVal)} KK` : 'Tidak tersedia';

  const kabCount = geo?.child_counts?.kabupaten_count;
  const kecCount = geo?.child_counts?.kecamatan_count;
  const kecFormatted =
    kecCount != null
      ? `${kecCount} Kecamatan`
      : 'Tidak tersedia';

  const desaCount = geo?.child_counts?.desa_count ?? geo?.scope_village_count;
  const desaFormatted =
    desaCount != null
      ? `${desaCount} Desa / Kelurahan`
      : 'Tidak tersedia';

  const activeTheme =
    editorial?.theme ||
    (effectiveLevel === 'provinsi'
      ? 'from-amber-600 via-blue-900 to-indigo-950'
      : effectiveLevel === 'kabupaten'
      ? 'from-blue-700 to-slate-900'
      : effectiveLevel === 'kecamatan'
      ? 'from-emerald-700 to-slate-900'
      : 'from-amber-700 to-slate-900');

  const activeAccent =
    editorial?.accent ||
    (effectiveLevel === 'kecamatan'
      ? 'bg-emerald-500'
      : effectiveLevel === 'desa'
      ? 'bg-amber-500'
      : 'bg-blue-500');

  const containerVariants: any = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };

  const itemVariants: any = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } },
  };

  const emblemUrl = getWilayahLogo(effectiveLevel, geo?.kode || presentationSlug || id);

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans">
      <div
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-out flex justify-center ${
          isScrolled ? 'pt-2 px-3' : 'pt-2.5 px-4 lg:px-8'
        }`}
      >
        <nav
          className={`w-full transition-all duration-300 flex items-center justify-between ${
            isScrolled
              ? 'max-w-4xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-md rounded-full px-5 py-1.5 border border-slate-200/60'
              : 'max-w-5xl px-2 py-1.5 bg-transparent text-white'
          }`}
        >
          <Link to="/" className="flex items-center gap-2.5 cursor-pointer group">
            <div className="flex items-center justify-center h-8 rounded-lg">
              <img
                src="/logo-bentang-lampung.png"
                alt="Logo Bentang Lampung"
                className={`h-full w-auto object-contain drop-shadow-md group-hover:scale-105 transition-transform ${
                  !isScrolled ? 'brightness-0 invert' : ''
                }`}
                onError={(e: any) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
            <div className="flex flex-col justify-center drop-shadow-md">
              <h1
                className={`font-black tracking-tight text-sm md:text-base leading-none ${
                  isScrolled ? 'text-[#003399]' : 'text-white'
                }`}
              >
                PROFIL WILAYAH
              </h1>
            </div>
          </Link>

          <div className="flex items-center gap-3 md:gap-4 font-bold text-xs">
            <button
              onClick={handleBackToMap}
              className={`transition-colors drop-shadow-md flex items-center gap-1.5 ${
                isScrolled ? 'text-[#003399] hover:text-[#F59E0B]' : 'text-white hover:text-amber-300'
              }`}
            >
              <ArrowLeft size={14} /> Kembali ke Peta
            </button>
            <Link
              to={ROUTES.HOME}
              className={`transition-colors drop-shadow-md ${
                isScrolled ? 'text-[#003399] hover:text-[#F59E0B]' : 'text-white hover:text-amber-300'
              }`}
            >
              Beranda
            </Link>
            <Link
              to={ROUTES.LOGIN}
              className="flex items-center gap-1.5 px-3.5 py-1 rounded-full font-bold text-xs transition-all shadow-sm bg-[#F59E0B] text-white hover:bg-amber-400 border border-amber-300"
            >
              <LogIn size={12} /> Login
            </Link>
          </div>
        </nav>
      </div>

      <div
        className={`relative text-white pt-16 pb-8 md:pt-20 md:pb-9 px-4 sm:px-6 overflow-hidden bg-gradient-to-br ${activeTheme}`}
      >
        <div
          className="absolute inset-0 opacity-15"
          style={{ backgroundImage: 'radial-gradient(circle at center, #ffffff 0%, transparent 70%)' }}
        ></div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="max-w-4xl mx-auto relative z-10 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center gap-1 text-[11px] text-white/80 font-medium">
            {breadcrumbItems.map((item, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight size={11} className="text-white/40 flex-shrink-0" />}
                {item.route ? (
                  <Link to={item.route} className="hover:text-amber-300 transition-colors">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-white font-bold">{item.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4 sm:gap-5 w-full mt-0.5">
            <div className="w-20 h-20 md:w-24 md:h-24 flex-shrink-0 bg-white/95 rounded-xl shadow-lg flex items-center justify-center p-2.5 border-2 border-white/40 backdrop-blur-md">
              {emblemUrl && !imageError ? (
                <img
                  src={emblemUrl}
                  alt={regionName}
                  className="w-full h-full object-contain drop-shadow-sm hover:scale-105 transition-transform duration-200"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-600">
                  {effectiveLevel === 'kabupaten' || effectiveLevel === 'provinsi' ? (
                    <Landmark className="w-9 h-9 text-blue-600" />
                  ) : effectiveLevel === 'kecamatan' ? (
                    <Building2 className="w-9 h-9 text-emerald-600" />
                  ) : (
                    <MapPin className="w-9 h-9 text-amber-600" />
                  )}
                  <span className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                    {badgeLevel}
                  </span>
                </div>
              )}
            </div>

            <div className="text-center md:text-left flex-1">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1.5">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full ${activeAccent} bg-opacity-40 border border-white/40 text-white font-bold text-[10px] tracking-wider uppercase shadow-sm`}
                >
                  {badgeLevel}
                </span>
                {(geo?.kode || (effectiveLevel === 'provinsi' ? '18' : null)) && (
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-white/90 text-[10px] font-mono border border-white/20">
                    Kode: {geo?.kode || (effectiveLevel === 'provinsi' ? '18' : '')}
                  </span>
                )}
              </div>

              <h1 className="text-xl md:text-3xl font-black mb-1 tracking-tight drop-shadow-md leading-tight">
                {regionName}
              </h1>

              <p className="text-xs text-white/90 font-medium">{dynamicSubtitle}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="max-w-4xl mx-auto px-4 -mt-5 relative z-20 pb-16 space-y-4">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="bg-white rounded-2xl shadow-lg border border-slate-200/80 p-5 md:p-6"
        >
          <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-slate-100">
            <div>
              <h2 className="text-sm md:text-base font-black text-slate-800 tracking-tight uppercase flex items-center gap-2">
                Ringkasan Administratif
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Data administratif geodesik &amp; kependudukan terverifikasi
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg font-bold border border-blue-100">
              <ShieldCheck size={13} /> Master Data BENTANG
            </div>
          </div>

          {effectiveLevel === 'provinsi' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-blue-100 p-1.5 rounded-lg w-fit text-blue-600 mb-0.5">
                  <Map size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Luas Wilayah</p>
                <p className="text-base font-black text-slate-800">{areaFormatted}</p>
                <span className="text-[9px] text-slate-400 font-medium">Kalkulasi Geodesik</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-emerald-100 p-1.5 rounded-lg w-fit text-emerald-600 mb-0.5">
                  <Users size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Penduduk</p>
                <p className="text-base font-black text-slate-800">{populationFormatted}</p>
                <span className="text-[9px] text-slate-400 font-medium">Observasi Kanonikal</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-amber-100 p-1.5 rounded-lg w-fit text-amber-600 mb-0.5">
                  <Landmark size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kabupaten/Kota</p>
                <p className="text-base font-black text-slate-800">{kabCount} Wilayah</p>
                <span className="text-[9px] text-slate-400 font-medium">13 Kab, 2 Kota</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-purple-100 p-1.5 rounded-lg w-fit text-purple-600 mb-0.5">
                  <Building2 size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kecamatan</p>
                <p className="text-base font-black text-slate-800">{kecFormatted}</p>
                <span className="text-[9px] text-slate-400 font-medium">Unit Administratif</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-sky-100 p-1.5 rounded-lg w-fit text-sky-600 mb-0.5">
                  <Home size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Desa/Kelurahan</p>
                <p className="text-base font-black text-slate-800">{desaFormatted}</p>
                <span className="text-[9px] text-slate-400 font-medium">Cakupan Wilayah</span>
              </motion.div>
            </div>
          ) : effectiveLevel === 'kabupaten' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-blue-100 p-1.5 rounded-lg w-fit text-blue-600 mb-0.5">
                  <Map size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Luas Wilayah</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-20 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{areaFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Kalkulasi Geodesik PostGIS</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-emerald-100 p-1.5 rounded-lg w-fit text-emerald-600 mb-0.5">
                  <Users size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Jumlah Penduduk</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-24 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{populationFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Observasi Kanonikal</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-amber-100 p-1.5 rounded-lg w-fit text-amber-600 mb-0.5">
                  <Landmark size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Jumlah Kecamatan</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-16 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{kecFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Unit Administratif</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-purple-100 p-1.5 rounded-lg w-fit text-purple-600 mb-0.5">
                  <Building2 size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Desa / Kelurahan</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-16 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{desaFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Cakupan Wilayah</span>
              </motion.div>
            </div>
          ) : effectiveLevel === 'kecamatan' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-blue-100 p-1.5 rounded-lg w-fit text-blue-600 mb-0.5">
                  <Map size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Luas Wilayah</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-20 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{areaFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Kalkulasi Geodesik PostGIS</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-emerald-100 p-1.5 rounded-lg w-fit text-emerald-600 mb-0.5">
                  <Users size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Jumlah Penduduk</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-24 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{populationFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Observasi Kanonikal</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-amber-100 p-1.5 rounded-lg w-fit text-amber-600 mb-0.5">
                  <Building2 size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Desa / Kelurahan</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-16 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{desaFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Wilayah Binaan</span>
              </motion.div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-blue-100 p-1.5 rounded-lg w-fit text-blue-600 mb-0.5">
                  <Map size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Luas Wilayah</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-20 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{areaFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Kalkulasi Geodesik PostGIS</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-emerald-100 p-1.5 rounded-lg w-fit text-emerald-600 mb-0.5">
                  <Users size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Jumlah Penduduk</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-24 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{populationFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Observasi Kanonikal</span>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="bg-purple-100 p-1.5 rounded-lg w-fit text-purple-600 mb-0.5">
                  <Home size={16} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kepala Keluarga (KK)</p>
                {isSummaryLoading ? (
                  <div className="h-6 w-16 bg-slate-200 rounded animate-pulse my-0.5" />
                ) : (
                  <p className="text-base md:text-lg font-black text-slate-800">{kkFormatted}</p>
                )}
                <span className="text-[9px] text-slate-400 font-medium">Keluarga Terdaftar</span>
              </motion.div>
            </div>
          )}
        </motion.div>

        <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 p-5 md:p-6">
          <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-slate-100">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Landmark size={18} />
            </div>
            <div>
              <h2 className="text-sm md:text-base font-black text-slate-800 tracking-tight uppercase">
                Tentang {regionName}
              </h2>
              <p className="text-[11px] text-slate-500">
                Karakteristik daerah, posisi geografis, dan gambaran umum administrasi
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed">
              {editorial?.description ||
                (effectiveLevel === 'kecamatan'
                  ? `Kecamatan ${regionName} merupakan salah satu unit pemerintahan tingkat kecamatan di ${
                      geo?.hierarchy?.kabupaten_nama || 'Provinsi Lampung'
                    } yang berperan aktif dalam mengoordinasikan penyelenggaraan pemerintahan, pelayanan administrasi kependudukan, serta pembangunan sarana prasarana perdesaan.`
                  : effectiveLevel === 'desa'
                  ? `Desa/Kelurahan ${regionName} merupakan unit pemerintahan tingkat dasar di Kecamatan ${
                      geo?.hierarchy?.kecamatan_nama || ''
                    }, ${
                      geo?.hierarchy?.kabupaten_nama || 'Provinsi Lampung'
                    }. Berperan langsung sebagai garda terdepan pelayanan kemasyarakatan dan tata kelola lingkungan lokal.`
                  : `Wilayah administratif ${regionName} di Provinsi Lampung.`)}
            </p>

            {effectiveLevel === 'kecamatan' && (
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Gambaran Administratif
                </h4>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Secara administratif, Kecamatan {regionName} berada di bawah koordinasi Pemerintah Daerah{' '}
                  {geo?.hierarchy?.kabupaten_nama || 'Kabupaten di Lampung'} dan membina{' '}
                  {desaCount != null ? `${desaCount} desa/kelurahan` : 'desa-desa'} dalam wilayah kerjanya.
                </p>
              </div>
            )}

            {editorial?.sejarah && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Compass size={13} className="text-amber-500" /> Latar Belakang &amp; Sejarah
                </h4>
                <p className="text-slate-600 text-xs leading-relaxed">{editorial.sejarah}</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-slate-100">
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <Sprout size={18} />
            </div>
            <div>
              <h2 className="text-sm md:text-base font-black text-slate-800 tracking-tight uppercase">
                Potensi Daerah Unggulan
              </h2>
              <p className="text-[11px] text-slate-500">
                Pemetaan sektor potensi ekonomi dan sumber daya berdasarkan data riil wilayah
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-gradient-to-br from-amber-50/60 to-yellow-50/30 p-3.5 rounded-xl border border-amber-100 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-amber-700 font-bold text-xs md:text-sm">
                <Sprout size={16} className="text-amber-600" />
                <span>Sektor Pertanian &amp; Pangan</span>
              </div>
              <p className="text-slate-600 text-xs leading-relaxed">
                {editorial?.potensi.pertanian ||
                  (effectiveLevel === 'kecamatan'
                    ? `Pengembangan pertanian tanaman pangan lokal, persawahan dan palawija sesuai agroklimat ${
                        geo?.hierarchy?.kabupaten_nama || 'wilayah'
                      }.`
                    : `Pengembangan ketahanan pangan keluarga dan pertanian lahan pekarangan di ${regionName}.`)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-emerald-50/60 to-teal-50/30 p-3.5 rounded-xl border border-emerald-100 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs md:text-sm">
                <Trees size={16} className="text-emerald-600" />
                <span>Sektor Perkebunan</span>
              </div>
              <p className="text-slate-600 text-xs leading-relaxed">
                {editorial?.potensi.perkebunan ||
                  (effectiveLevel === 'kecamatan'
                    ? `Perkebunan rakyat terpadu yang mendukung komoditas utama ${
                        geo?.hierarchy?.kabupaten_nama || 'kabupaten'
                      }.`
                    : `Hasil kebun dan budidaya tanaman tahunan masyarakat desa.`)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-sky-50/60 to-blue-50/30 p-3.5 rounded-xl border border-sky-100 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-sky-700 font-bold text-xs md:text-sm">
                <Fish size={16} className="text-sky-600" />
                <span>Sektor Perikanan &amp; Peternakan</span>
              </div>
              <p className="text-slate-600 text-xs leading-relaxed">
                {editorial?.potensi.perikanan ||
                  (effectiveLevel === 'kecamatan'
                    ? `Budidaya perikanan air tawar kolam rakyat atau perairan tangkap di Kecamatan ${regionName}.`
                    : `Pengembangan ternak rakyat dan kolam ikan pekarangan skala keluarga.`)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-50/60 to-indigo-50/30 p-3.5 rounded-xl border border-purple-100 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-purple-700 font-bold text-xs md:text-sm">
                <Palmtree size={16} className="text-purple-600" />
                <span>Pariwisata &amp; Perekonomian Lokal</span>
              </div>
              <p className="text-slate-600 text-xs leading-relaxed">
                {editorial?.potensi.pariwisata ||
                  (effectiveLevel === 'kecamatan'
                    ? `Potensi wisata alam lokal, pasar perdesaan, dan pusat aktivitas ekonomi kemasyarakatan.`
                    : `Pemberdayaan usaha mikro, kerajinan lokal, dan keasrian lingkungan pedesaan.`)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-slate-100">
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Compass size={18} />
            </div>
            <div>
              <h2 className="text-sm md:text-base font-black text-slate-800 tracking-tight uppercase">
                Informasi Geografis &amp; Topografi
              </h2>
              <p className="text-[11px] text-slate-500">
                Kondisi bentang alam, koordinat letak, dan batas administratif
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  Luas Geodesik Wilayah
                </p>
                <p className="text-base font-black text-slate-800">{areaFormatted}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Dihitung secara akurat menggunakan PostGIS Geodesic Area pada ellipsoid WGS84.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                  <MapPin size={12} className="text-blue-500" /> Letak Geografis
                </p>
                <p className="text-slate-600 text-xs leading-relaxed">
                  {editorial?.geografis.letak ||
                    (effectiveLevel === 'kecamatan'
                      ? `Terletak di dalam koordinat teritorial ${
                          geo?.hierarchy?.kabupaten_nama || 'Provinsi Lampung'
                        } dengan kode wilayah resmi ${geo?.kode || '-'}.`
                      : `Berada pada koordinat territorial ${
                          geo?.hierarchy?.kecamatan_nama ? `Kecamatan ${geo.hierarchy.kecamatan_nama}, ` : ''
                        }${geo?.hierarchy?.kabupaten_nama || 'Provinsi Lampung'}.`)}
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                  <Mountain size={12} className="text-emerald-500" /> Karakter Topografi
                </p>
                <p className="text-slate-600 text-xs leading-relaxed">
                  {editorial?.geografis.topografi ||
                    (effectiveLevel === 'kecamatan'
                      ? `Karakteristik bentang alam mengikuti kontur morfologi ${
                          geo?.hierarchy?.kabupaten_nama || 'wilayah sekitarnya'
                        }.`
                      : `Lanskap topografi lokal unit permukiman dan lahan kelolaan perdesaan.`)}
                </p>
              </div>
            </div>

            <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/60 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Compass size={14} className="text-indigo-600" />
                  Batas Wilayah Administratif
                </h3>

                {editorial?.geografis.batas ? (
                  <div className="space-y-2">
                    <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/50 shadow-sm">
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded min-w-[50px] text-center">
                        UTARA
                      </span>
                      <span className="text-xs text-slate-700 font-medium">{editorial.geografis.batas.utara}</span>
                    </div>

                    <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/50 shadow-sm">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded min-w-[50px] text-center">
                        SELATAN
                      </span>
                      <span className="text-xs text-slate-700 font-medium">{editorial.geografis.batas.selatan}</span>
                    </div>

                    <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/50 shadow-sm">
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded min-w-[50px] text-center">
                        BARAT
                      </span>
                      <span className="text-xs text-slate-700 font-medium">{editorial.geografis.batas.barat}</span>
                    </div>

                    <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/50 shadow-sm">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded min-w-[50px] text-center">
                        TIMUR
                      </span>
                      <span className="text-xs text-slate-700 font-medium">{editorial.geografis.batas.timur}</span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white p-3 rounded-lg border border-slate-200/50 text-xs text-slate-600 leading-relaxed">
                    Batas wilayah administratif {regionName} terdaftar secara geospasial pada batas poligonal resmi
                    master data kartografi BENTANG Lampung di bawah yurisdiksi Pemerintah Daerah{' '}
                    {geo?.hierarchy?.kabupaten_nama || 'Provinsi Lampung'}.
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-mono">Kode Wilayah: {geo?.kode || id || '-'}</span>
                <button
                  onClick={handleBackToMap}
                  className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition"
                >
                  <Map size={12} /> Tampilkan di Peta
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default KabupatenInfoPage;
