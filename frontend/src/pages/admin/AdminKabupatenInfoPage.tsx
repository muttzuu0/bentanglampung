import { useMemo, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { ArrowLeft, Map, Users, TrendingUp, Landmark, Leaf, Briefcase, Save } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { getWilayahLogo } from '@/utils';

const kabupatenData: Record<string, any> = {
  'bandarlampung': {
    name: 'Kota Bandar Lampung',
    type: 'Kota',
    description: 'Pusat pemerintahan, perdagangan, dan jasa Provinsi Lampung. Merupakan kota terbesar dan paling padat di provinsi ini.',
    history: 'Kota Bandar Lampung terbentuk dari penggabungan kota kembar Tanjungkarang dan Telukbetung pada tahun 1982. Sebagai ibu kota provinsi, kota ini menjadi etalase utama pembangunan ekonomi dan budaya di ujung selatan Pulau Sumatera. Bandar Lampung memiliki kontur geografis unik yang memadukan kawasan pesisir dengan perbukitan, menjadikannya salah satu kota pelabuhan strategis di Indonesia.',
    area: '169,21 km²',
    population: '1.166.066 jiwa',
    kecamatan: 20,
    desa: 126,
    potensi: ['Perdagangan & Jasa', 'Pariwisata Kota', 'Industri Pengolahan'],
    icon: <Landmark className="w-12 h-12 text-blue-500" />,
    theme: 'from-blue-600 to-slate-900',
    accent: 'bg-blue-500'
  },
  'metro': {
    name: 'Kota Metro',
    type: 'Kota',
    description: 'Kota pendidikan dan perdagangan di Lampung, terkenal dengan tata kotanya yang rapi peninggalan kolonisasi.',
    history: 'Awalnya merupakan kawasan kolonisasi Belanda bernama Trimurjo pada tahun 1936. Kota ini dirancang sebagai daerah pertanian yang tertata rapi. Kini, Metro telah bertransformasi menjadi pusat pendidikan (Kota Pelajar) di Provinsi Lampung dengan fasilitas infrastruktur publik dan ruang terbuka hijau yang sangat baik.',
    area: '68,74 km²',
    population: '168.395 jiwa',
    kecamatan: 5,
    desa: 22,
    potensi: ['Pendidikan', 'Perdagangan', 'Pertanian Sawah'],
    icon: <Briefcase className="w-12 h-12 text-emerald-500" />,
    theme: 'from-emerald-600 to-teal-900',
    accent: 'bg-emerald-500'
  },
  'lampungselatan': {
    name: 'Kabupaten Lampung Selatan',
    type: 'Kabupaten',
    description: 'Gerbang utama Pulau Sumatera dari Jawa. Memiliki banyak pantai indah dan Gunung Rajabasa.',
    history: 'Terbentuk pada tahun 1959 seiring pembentukan Provinsi Lampung. Sebagai pintu gerbang utama Sumatera via Pelabuhan Bakauheni, Lampung Selatan memiliki posisi geopolitik dan ekonomi yang sangat strategis. Daerah ini juga kaya akan potensi pariwisata bahari dan pesona vulkanik Gunung Rajabasa yang eksotis.',
    area: '2.007,01 km²',
    population: '1.063.696 jiwa',
    kecamatan: 17,
    desa: 260,
    potensi: ['Pariwisata Pantai', 'Pelabuhan (Bakauheni)', 'Perkebunan Pisang'],
    icon: <Map className="w-12 h-12 text-red-500" />,
    theme: 'from-red-600 to-rose-900',
    accent: 'bg-red-500'
  },
  'lampungtengah': {
    name: 'Kabupaten Lampung Tengah',
    type: 'Kabupaten',
    description: 'Kabupaten dengan wilayah terluas dan populasi terbanyak di Lampung, lumbung pangan provinsi.',
    history: 'Pernah menjadi kabupaten induk yang melahirkan banyak kabupaten baru (seperti Lampung Timur dan Metro). Lampung Tengah merupakan tulang punggung ketahanan pangan dan agroindustri di Lampung, dengan produksi singkong, padi, dan peternakan berskala nasional yang menjadikannya pusat ekonomi pedesaan terkuat.',
    area: '3.802,68 km²',
    population: '1.460.045 jiwa',
    kecamatan: 28,
    desa: 311,
    potensi: ['Pertanian Padi & Singkong', 'Peternakan', 'Perkebunan Tebu & Nanas'],
    icon: <Leaf className="w-12 h-12 text-yellow-500" />,
    theme: 'from-amber-500 to-yellow-900',
    accent: 'bg-amber-500'
  },
  'lampungtimur': {
    name: 'Kabupaten Lampung Timur',
    type: 'Kabupaten',
    description: 'Terkenal dengan Taman Nasional Way Kambas, pusat konservasi Gajah Sumatera dan Badak Sumatera.',
    history: 'Dimekarkan dari Kabupaten Lampung Tengah pada tahun 1999. Lampung Timur memiliki ekosistem alam yang luar biasa, berpusat di Taman Nasional Way Kambas yang menjadi ikon konservasi global. Selain itu, kawasan pesisirnya menjadi tulang punggung produksi perikanan tangkap dan budidaya di Lampung.',
    area: '5.325,03 km²',
    population: '1.110.340 jiwa',
    kecamatan: 24,
    desa: 264,
    potensi: ['Pariwisata Konservasi', 'Pertanian Jagung', 'Perikanan Tangkap'],
    icon: <Leaf className="w-12 h-12 text-teal-600" />,
    theme: 'from-teal-600 to-emerald-900',
    accent: 'bg-teal-500'
  },
  'lampungutara': {
    name: 'Kabupaten Lampung Utara',
    type: 'Kabupaten',
    description: 'Salah satu kabupaten tertua di Lampung, dijuluki Bumi Ragem Tunas Lampung yang sarat akan nilai adat.',
    history: 'Berdiri sebelum kemerdekaan, Lampung Utara merupakan kabupaten "ibu" bagi sebagian besar kabupaten di wilayah utara dan barat Lampung. Daerah ini memiliki akar budaya adat Pepadun yang sangat kental, serta sejarah panjang sebagai sentra perkebunan lada (black pepper) yang pernah mengharumkan nama Lampung di mata dunia.',
    area: '2.725,63 km²',
    population: '633.099 jiwa',
    kecamatan: 23,
    desa: 247,
    potensi: ['Perkebunan Kopi', 'Perkebunan Lada', 'Pertanian'],
    icon: <TrendingUp className="w-12 h-12 text-orange-500" />,
    theme: 'from-orange-600 to-amber-900',
    accent: 'bg-orange-500'
  },
  'lampungbarat': {
    name: 'Kabupaten Lampung Barat',
    type: 'Kabupaten',
    description: 'Daerah dataran tinggi dan pegunungan, surganya Kopi Robusta Lampung dan wisata alam Suoh.',
    history: 'Dibentuk pada tahun 1991 hasil pemekaran dari Kabupaten Lampung Utara. Dengan kontur dataran tinggi yang didominasi oleh Taman Nasional Bukit Barisan Selatan (TNBBS), daerah ini merupakan sentra penghasil Kopi Robusta terbaik sekaligus memiliki lanskap geotermal Suoh dan Danau Ranau yang memukau.',
    area: '2.142,78 km²',
    population: '302.139 jiwa',
    kecamatan: 15,
    desa: 136,
    potensi: ['Kopi Robusta', 'Pariwisata Alam (Danau Ranau)', 'Sayur-sayuran'],
    icon: <Leaf className="w-12 h-12 text-green-700" />,
    theme: 'from-green-700 to-emerald-900',
    accent: 'bg-green-600'
  },
  'tanggamus': {
    name: 'Kabupaten Tanggamus',
    type: 'Kabupaten',
    description: 'Terletak di pesisir Teluk Semaka, kaya akan hasil laut, air terjun, dan pegunungan yang asri.',
    history: 'Dimekarkan dari Kabupaten Lampung Selatan pada tahun 1997. Diberi nama dari keagungan Gunung Tanggamus, kabupaten ini merupakan perpaduan harmonis antara pesisir pantai Teluk Semaka yang melengkung indah dan pegunungan hijau yang kaya akan air terjun dan habitat lumba-lumba di Teluk Kiluan.',
    area: '4.654,96 km²',
    population: '640.275 jiwa',
    kecamatan: 20,
    desa: 302,
    potensi: ['Perikanan Laut', 'Pariwisata (Teluk Kiluan)', 'Perkebunan Pepaya'],
    icon: <Map className="w-12 h-12 text-sky-500" />,
    theme: 'from-sky-600 to-blue-900',
    accent: 'bg-sky-500'
  },
  'tulangbawang': {
    name: 'Kabupaten Tulang Bawang',
    type: 'Kabupaten',
    description: 'Wilayah perairan sungai besar dan sentra pertambakan udang terbesar di Asia Tenggara.',
    history: 'Dimekarkan pada tahun 1997 dari Kabupaten Lampung Utara. Sejarahnya kental dengan peninggalan Kerajaan Tulang Bawang. Saat ini dikenal sebagai pusat budidaya perikanan, terutama tambak udang Dipasena dan Bratasena yang pernah menjadi yang terbesar di Asia Tenggara.',
    area: '3.466,32 km²',
    population: '430.021 jiwa',
    kecamatan: 15,
    desa: 151,
    potensi: ['Pertambakan Udang', 'Perkebunan Tebu', 'Perikanan Sungai'],
    icon: <TrendingUp className="w-12 h-12 text-cyan-600" />,
    theme: 'from-cyan-600 to-sky-900',
    accent: 'bg-cyan-500'
  },
  'waykanan': {
    name: 'Kabupaten Way Kanan',
    type: 'Kabupaten',
    description: 'Berbatasan langsung dengan Sumatera Selatan, dijuluki Bumi Ramik Ragom.',
    history: 'Dimekarkan pada tahun 1999 dari Kabupaten Lampung Utara. Terletak di perbatasan utara, Way Kanan menjadi wilayah strategis yang dilintasi jalan lintas tengah Sumatera. Wilayah ini didominasi oleh perkebunan karet, kelapa sawit, dan aliran sungai-sungai besar yang kaya potensi sumber daya alam.',
    area: '3.921,63 km²',
    population: '473.575 jiwa',
    kecamatan: 14,
    desa: 227,
    potensi: ['Pertanian Karet', 'Kelapa Sawit', 'Pertambangan Batu Bara'],
    icon: <Briefcase className="w-12 h-12 text-slate-700" />,
    theme: 'from-slate-700 to-zinc-900',
    accent: 'bg-slate-600'
  },
  'mesuji': {
    name: 'Kabupaten Mesuji',
    type: 'Kabupaten',
    description: 'Kabupaten paling utara dengan dominasi kawasan rawa dan perkebunan kelapa sawit yang luas.',
    history: 'Dimekarkan dari Kabupaten Tulang Bawang pada tahun 2008. Meski menjadi salah satu kabupaten termuda, Mesuji berkembang pesat melalui sektor agribisnis kelapa sawit dan karet. Karakteristik wilayahnya yang berupa dataran rendah dan rawa menjadikannya unik dari sisi hidrologis.',
    area: '2.184,00 km²',
    population: '227.518 jiwa',
    kecamatan: 7,
    desa: 105,
    potensi: ['Kelapa Sawit', 'Karet', 'Pertanian Padi'],
    icon: <Leaf className="w-12 h-12 text-lime-600" />,
    theme: 'from-lime-600 to-green-900',
    accent: 'bg-lime-500'
  },
  'pesawaran': {
    name: 'Kabupaten Pesawaran',
    type: 'Kabupaten',
    description: 'Memiliki banyak wisata bahari terkenal seperti Pulau Pahawang, Tegal Mas, dan Mutun.',
    history: 'Pemekaran dari Kabupaten Lampung Selatan pada tahun 2007. Pesawaran dijuluki sebagai "Maldives-nya Lampung" karena memiliki gugusan pulau-pulau kecil dengan pesona terumbu karang dan pantai tropis yang indah, dipadukan dengan potensi militer dari pangkalan angkatan laut Piabung.',
    area: '1.277,41 km²',
    population: '477.468 jiwa',
    kecamatan: 11,
    desa: 148,
    potensi: ['Pariwisata Bahari', 'Perikanan Budidaya', 'Kakao'],
    icon: <Map className="w-12 h-12 text-cyan-500" />,
    theme: 'from-cyan-500 to-blue-900',
    accent: 'bg-cyan-400'
  },
  'pringsewu': {
    name: 'Kabupaten Pringsewu',
    type: 'Kabupaten',
    description: 'Kota pendidikan dan jasa yang padat penduduk, terkenal dengan julukan kota seribu bambu.',
    history: 'Dimekarkan dari Kabupaten Tanggamus pada tahun 2008. Pringsewu berkembang dari sebuah desa transmigrasi menjadi salah satu pusat ekonomi, jasa, dan pendidikan paling dinamis di Lampung, dengan keragaman budaya dan toleransi beragama yang sangat tinggi.',
    area: '625,00 km²',
    population: '405.466 jiwa',
    kecamatan: 9,
    desa: 131,
    potensi: ['Perdagangan', 'Pariwisata', 'Padi & Palawija'],
    icon: <Landmark className="w-12 h-12 text-indigo-500" />,
    theme: 'from-indigo-600 to-violet-900',
    accent: 'bg-indigo-500'
  },
  'tulangbawangbarat': {
    name: 'Kab. Tulang Bawang Barat',
    type: 'Kabupaten',
    description: 'Dikenal luas berkat visi pembangunan arsitektur ikonik seperti Islamic Center dan Patung Mego Pak.',
    history: 'Dimekarkan dari Kabupaten Tulang Bawang pada tahun 2008. Tubaba (sebutan populernya) telah bertransformasi secara menakjubkan dari daerah pedalaman menjadi ikon destinasi wisata seni, arsitektur, dan budaya modern yang memukau di level nasional maupun internasional.',
    area: '1.201,00 km²',
    population: '286.162 jiwa',
    kecamatan: 9,
    desa: 103,
    potensi: ['Pariwisata Budaya & Arsitektur', 'Kelapa Sawit', 'Karet'],
    icon: <Landmark className="w-12 h-12 text-fuchsia-600" />,
    theme: 'from-fuchsia-600 to-purple-900',
    accent: 'bg-fuchsia-500'
  },
  'pesisirbarat': {
    name: 'Kabupaten Pesisir Barat',
    type: 'Kabupaten',
    description: 'Surganya para peselancar dunia. Tanjung Setia adalah destinasi surfing bertaraf internasional.',
    history: 'Dimekarkan dari Kabupaten Lampung Barat pada tahun 2012. Terletak di tepi Samudra Hindia, kawasan ini dijuluki "Krui" dan terkenal hingga mancanegara karena ombak pantainya yang menantang. Selain surfing, daerah ini juga merupakan penghasil getah damar mata kucing terbaik di dunia.',
    area: '2.907,23 km²',
    population: '162.697 jiwa',
    kecamatan: 11,
    desa: 118,
    potensi: ['Pariwisata Selancar (Surfing)', 'Damar Mata Kucing', 'Perikanan Tangkap'],
    icon: <Map className="w-12 h-12 text-sky-400" />,
    theme: 'from-sky-400 to-blue-900',
    accent: 'bg-sky-400'
  }
};

export function AdminKabupatenInfoPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const initialData = useMemo(() => {
    if (!id) return null;
    return kabupatenData[id.toLowerCase()];
  }, [id]);

  const [editData, setEditData] = useState<any>(initialData);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setEditData(initialData);
    }
  }, [initialData]);

  if (!editData) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-xl m-6">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-4">Kabupaten Tidak Ditemukan</h1>
        <button 
          onClick={() => navigate('/admin/peta')}
          className="bg-primary-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-700 transition"
        >
          Kembali ke Peta Admin
        </button>
      </div>
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    setIsSaving(false);
    toast.success('Perubahan profil wilayah berhasil disimpan!');
  };

  const containerVariants: any = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants: any = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <div className="relative font-sans -m-6 lg:-m-8">
      <div className="fixed bottom-8 right-8 z-50">
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 bg-[#F59E0B] hover:bg-amber-600 text-white px-6 py-3 rounded-full font-bold shadow-[0_4px_20px_rgba(245,158,11,0.5)] transition-transform hover:scale-105 disabled:opacity-70 disabled:hover:scale-100"
        >
          {isSaving ? <span className="animate-spin text-xl">↻</span> : <Save size={20} />}
          {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>

      <div className={`relative text-white pt-20 pb-20 px-6 overflow-hidden bg-gradient-to-br ${editData.theme || 'from-blue-600 to-indigo-900'}`}>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at center, #ffffff 0%, transparent 70%)' }}></div>
        
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-5xl mx-auto relative z-10 flex flex-col md:flex-row items-center gap-10"
        >
          <div className="flex flex-col gap-6 items-center md:items-start w-full">
            <button 
              onClick={() => navigate('/admin/peta')}
              className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl backdrop-blur-md transition-all flex items-center gap-2 font-bold shadow-lg border border-white/20 self-start"
            >
              <ArrowLeft size={18} /> Kembali ke Peta Admin
            </button>
            <div className="flex flex-col md:flex-row items-center gap-10 w-full">

          <div className="mt-8 md:mt-0 bg-white p-6 rounded-[2rem] shadow-2xl flex-shrink-0 flex items-center justify-center border-4 border-white/20">
            <img 
              src={getWilayahLogo('kabupaten', id) ?? undefined} 
              alt={editData.name} 
              className="w-32 h-32 md:w-48 md:h-48 object-contain drop-shadow-xl hover:scale-105 transition-transform duration-500"
              onError={(e: any) => e.target.style.display = 'none'}
            />
          </div>
          
          <div className="text-center md:text-left w-full flex-1">
            <div className={`inline-block px-4 py-1.5 rounded-full ${editData.accent || 'bg-blue-500'} bg-opacity-20 border border-white/30 text-white font-semibold text-sm tracking-widest uppercase mb-4 shadow-[0_0_15px_rgba(255,255,255,0.2)]`}>
              Profil {editData.type} (Mode Edit)
            </div>
            <input 
              value={editData.name}
              onChange={(e) => setEditData({...editData, name: e.target.value})}
              className="w-full bg-white/10 border border-white/30 rounded-lg px-4 py-2 text-3xl md:text-5xl font-black mb-4 tracking-tight text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <textarea
              value={editData.description}
              onChange={(e) => setEditData({...editData, description: e.target.value})}
              rows={3}
              className="w-full bg-white/10 border border-white/30 rounded-lg px-4 py-2 text-lg md:text-xl text-white/90 leading-relaxed placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-amber-400 custom-scrollbar-light"
            />
          </div>
          </div>
          </div>
        </motion.div>
      </div>

      <div className="max-w-5xl mx-auto px-6 -mt-8 relative z-20 pb-20">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="bg-white dark:bg-surface-900 rounded-3xl shadow-xl border border-slate-200 dark:border-surface-700 p-8 md:p-12"
        >
          <motion.div variants={itemVariants} className="mb-10 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-surface-800 p-6 rounded-2xl border border-slate-100 dark:border-surface-700">
             <h2 className={`text-xl font-bold mb-3 bg-gradient-to-r ${editData.theme || 'from-blue-600 to-indigo-900'} bg-clip-text text-transparent`}>
               Sejarah & Profil Singkat
             </h2>
             <textarea 
               value={editData.history}
               onChange={(e) => setEditData({...editData, history: e.target.value})}
               rows={5}
               className="w-full bg-white dark:bg-surface-900 border border-slate-200 dark:border-surface-600 rounded-lg px-4 py-3 leading-relaxed text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-amber-400"
             />
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <motion.div variants={itemVariants} className="bg-slate-50 dark:bg-surface-800 p-6 rounded-2xl border border-slate-100 dark:border-surface-700 flex flex-col gap-2">
              <div className="bg-blue-100 p-3 rounded-xl w-fit text-blue-600 mb-2">
                <Map size={24} />
              </div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Luas Wilayah</p>
              <input 
                value={editData.area}
                onChange={(e) => setEditData({...editData, area: e.target.value})}
                className="w-full bg-white dark:bg-surface-900 border border-slate-200 dark:border-surface-600 rounded px-3 py-1.5 text-xl font-black text-slate-800 dark:text-white"
              />
            </motion.div>
            
            <motion.div variants={itemVariants} className="bg-slate-50 dark:bg-surface-800 p-6 rounded-2xl border border-slate-100 dark:border-surface-700 flex flex-col gap-2">
              <div className="bg-emerald-100 p-3 rounded-xl w-fit text-emerald-600 mb-2">
                <Users size={24} />
              </div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Populasi</p>
              <input 
                value={editData.population}
                onChange={(e) => setEditData({...editData, population: e.target.value})}
                className="w-full bg-white dark:bg-surface-900 border border-slate-200 dark:border-surface-600 rounded px-3 py-1.5 text-xl font-black text-slate-800 dark:text-white"
              />
            </motion.div>

            <motion.div variants={itemVariants} className="bg-slate-50 dark:bg-surface-800 p-6 rounded-2xl border border-slate-100 dark:border-surface-700 flex flex-col gap-2 relative overflow-hidden">
              <div className="bg-amber-100 p-3 rounded-xl w-fit text-amber-600 mb-2 relative z-10">
                <Landmark size={24} />
              </div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider relative z-10">Jumlah Kecamatan</p>
              <input 
                type="number"
                value={editData.kecamatan}
                onChange={(e) => setEditData({...editData, kecamatan: parseInt(e.target.value)})}
                className="w-full bg-white dark:bg-surface-900 border border-slate-200 dark:border-surface-600 rounded px-3 py-1.5 text-2xl font-black text-slate-800 dark:text-white"
              />
            </motion.div>

            <motion.div variants={itemVariants} className="bg-slate-50 dark:bg-surface-800 p-6 rounded-2xl border border-slate-100 dark:border-surface-700 flex flex-col gap-2 relative overflow-hidden">
              <div className="bg-purple-100 p-3 rounded-xl w-fit text-purple-600 mb-2 relative z-10">
                <Briefcase size={24} />
              </div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider relative z-10">Jumlah Desa/Kelurahan</p>
              <input 
                type="number"
                value={editData.desa}
                onChange={(e) => setEditData({...editData, desa: parseInt(e.target.value)})}
                className="w-full bg-white dark:bg-surface-900 border border-slate-200 dark:border-surface-600 rounded px-3 py-1.5 text-2xl font-black text-slate-800 dark:text-white"
              />
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <motion.div variants={itemVariants}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">1</div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Sejarah Detil</h3>
              </div>
              <textarea 
                value={editData.history}
                onChange={(e) => setEditData({...editData, history: e.target.value})}
                rows={5}
                className="w-full ml-12 bg-slate-50 dark:bg-surface-800 border border-slate-200 dark:border-surface-600 rounded-lg px-4 py-3 leading-relaxed text-sm text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </motion.div>
            
            <motion.div variants={itemVariants}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold">2</div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Potensi Unggulan (Koma-separated)</h3>
              </div>
              <textarea 
                value={editData.potensi?.join(', ')}
                onChange={(e) => setEditData({...editData, potensi: e.target.value.split(',').map(s=>s.trim())})}
                rows={4}
                className="w-full ml-12 bg-slate-50 dark:bg-surface-800 border border-slate-200 dark:border-surface-600 rounded-lg px-4 py-3 leading-relaxed text-sm text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <p className="ml-12 mt-2 text-xs text-slate-400">Gunakan tanda koma (,) untuk memisahkan setiap potensi.</p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

