import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Search, ChevronRight, LogIn, ArrowRight, Mail, MapPin, Database, Layers, Info, X, CheckCircle, Phone, Globe, FileText, Download, ExternalLink, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ROUTES } from '@/constants';
import { LampungMap } from '../../components/LampungMap';
import { MapContainer, TileLayer, GeoJSON, Marker, Tooltip, useMap, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useKabupatenLayer, api } from '@/services';
import { stripInteriorRingsFromGeoJSON, escapeHtml } from '@/utils';
import { mapConfig } from '@/config';
import logoDiskominfotik from '@/assets/images/logo-diskominfotik.png';
import logoLampung from '@/assets/images/logo-lampung.png';
import { PublicGuideSection } from '@/components/public/PublicGuideSection';
import {
  downloadGuidePdf,
  GUIDE_PDF_VIEW_URL,
  GUIDE_PDF_API_INLINE_URL,
} from '@/utils/guidePdf';

const HERO_IMAGES = [
  "/images/siger.jpg",
  "/images/pahawang.jpg",
  "/images/kambas.jpg"
];

const SEARCH_SUGGESTIONS = [
  { text: "BENTANG Lampung", id: "hero-section" },
  { text: "Fitur Unggulan Platform", id: "features-section" },
  { text: "Peta Interaktif", id: "peta-section" },
  { text: "Panduan Penggunaan Publik", id: "panduan-section" },
  { text: "Pusat Bantuan & FAQ", id: "faq-section" },
  { text: "Hubungi Admin", id: "footer-section" },
];

if (typeof document !== 'undefined') {
  const existing = document.getElementById('bentang-landing-css');
  if (!existing) {
    const style = document.createElement('style');
    style.id = 'bentang-landing-css';
    style.textContent = `
      .leaflet-tooltip-premium {
        background: white !important;
        color: #003399 !important;
        font-weight: 800 !important;
        font-size: 13px !important;
        border: 2px solid #F59E0B !important;
        border-radius: 8px !important;
        padding: 6px 14px !important;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15) !important;
        white-space: nowrap !important;
      }
      .leaflet-tooltip-premium::before { border-top-color: #F59E0B !important; }
    `;
    document.head.appendChild(style);
  }
}

function ResetMapControl({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  return (
    <div className="leaflet-top leaflet-right" style={{ marginTop: '10px', marginRight: '10px' }}>
      <div className="leaflet-control">
        <button
          onClick={() => map.setView(center, zoom, { animate: true })}
          title="Kembalikan tampilan awal"
          style={{
            background: 'white',
            border: '2px solid #F59E0B',
            borderRadius: '10px',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            color: '#003399',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = '#F59E0B';
            (e.currentTarget as HTMLButtonElement).style.color = 'white';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'white';
            (e.currentTarget as HTMLButtonElement).style.color = '#003399';
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

export const LandingPage = () => {

  const [isScrolled, setIsScrolled] = useState(false);
  const [currentHeroImg, setCurrentHeroImg] = useState(0);
  const [logoError, setLogoError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeOverviewTab, setActiveOverviewTab] = useState<'peta' | 'data'>('peta');
  const [showContactForm, setShowContactForm] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDownloadGuidePdf = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      await downloadGuidePdf();
    } finally {
      setIsDownloadingPdf(false);
    }
  };
  const [publicDatasets, setPublicDatasets] = useState<any[]>([]);
  const { data: kabupatenData } = useKabupatenLayer();

  const cleanKabupatenData = React.useMemo(() => {
    return stripInteriorRingsFromGeoJSON(kabupatenData);
  }, [kabupatenData]);

  const markerCenters = React.useMemo(() => {
    if (!kabupatenData?.features) return [];
    return kabupatenData.features.map(f => {
      try {
        const layer = L.geoJSON(f);
        const bounds = layer.getBounds();
        const center = bounds.getCenter();
        return {
          id: f.properties?.reference?.kode || Math.random().toString(),
          nama: f.properties?.reference?.nama || 'Wilayah',
          center: [center.lat, center.lng] as [number, number]
        };
      } catch {
        return null;
      }
    }).filter(Boolean);
  }, [kabupatenData]);

  const customMarkerIcon = new L.DivIcon({
    className: 'custom-marker-icon',
    html: `
      <div style="width:44px;height:44px;transition:all 0.3s;cursor:pointer;filter:drop-shadow(0 4px 12px rgba(245,158,11,0.7));">
         <img src="/images/marker-gold.png" style="width:100%;height:100%;object-fit:contain;" alt="marker" />
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 44],
  });

  const customMarkerIconHover = new L.DivIcon({
    className: 'custom-marker-icon-hover',
    html: `
      <div style="width:56px;height:56px;transition:all 0.3s;cursor:pointer;filter:drop-shadow(0 6px 20px rgba(245,158,11,0.9));">
         <img src="/images/marker-gold.png" style="width:100%;height:100%;object-fit:contain;" alt="marker" />
      </div>
    `,
    iconSize: [56, 56],
    iconAnchor: [28, 56],
  });

  const [hoveredMarkerId, setHoveredMarkerId] = useState<string | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [showCatalogInfo, setShowCatalogInfo] = useState(false);

  const submitContactForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    setIsSubmitting(true);
    const formData = new FormData(formEl);

    try {
      await api.post('/public/contact', {
        name: String(formData.get('name') || '').trim(),
        email: String(formData.get('email') || '').trim(),
        subject: String(formData.get('subject') || '').trim() || null,
        message: String(formData.get('message') || '').trim(),
      });
      formEl.reset();
      setShowContactForm(false);
      setShowSuccessModal(true);
      window.dispatchEvent(new Event('bentang-notifications-updated'));
      setTimeout(() => setShowSuccessModal(false), 3500);
    } catch (err: any) {
      const payload = err?.response?.data;
      const firstErr =
        payload?.errors && typeof payload.errors === 'object'
          ? Object.values(payload.errors as Record<string, string[]>).flat().find(Boolean)
          : undefined;
      window.alert(firstErr || payload?.message || 'Pesan gagal dikirim. Periksa kembali isian Anda dan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = 300;
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    api.get('/public/data-catalog')
      .then((res: any) => {
        if (res.data) setPublicDatasets(res.data);
      })
      .catch((err: any) => console.error("Failed to load public data catalog", err));
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentHeroImg((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('opacity-100', 'translate-y-0');
          entry.target.classList.remove('opacity-0', 'translate-y-20');
        }
      });
    }, { threshold: 0.1 });

    const hiddenElements = document.querySelectorAll('.fade-in-section');
    hiddenElements.forEach((el) => observer.observe(el));

    return () => {
      hiddenElements.forEach((el) => observer.unobserve(el));
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchAction = (targetId: string) => {
    setShowSuggestions(false);
    setSearchQuery('');
    const resolvedTarget = targetId === 'peta-section' ? 'about-section' : targetId;
    if (resolvedTarget === 'hero-section') {
       window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
       document.getElementById(resolvedTarget)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const filteredSuggestions = SEARCH_SUGGESTIONS.filter(item => 
    item.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-white font-sans text-slate-800 overflow-x-hidden">
      
      <div className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out flex justify-center ${isScrolled ? 'pt-4 px-4' : 'pt-5 px-6 lg:px-12'}`}>
         <nav className={`w-full transition-all duration-500 ease-out flex items-center justify-between ${
            isScrolled 
               ? 'max-w-5xl bg-white/75 backdrop-blur-md shadow-xl rounded-full px-6 py-2 border border-white/20' 
               : 'max-w-7xl px-0 py-2 bg-transparent'
         }`}>
          
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-4 cursor-pointer">
            <div className={`flex items-center justify-center transition-all ${isScrolled ? 'h-10' : 'h-12'} rounded-xl`}>
               {!logoError ? (
                  <img 
                    src="/logo-bentang-lampung.png" 
                    alt="Logo Bentang Lampung" 
                    className="h-full w-auto object-contain drop-shadow-md" 
                    onError={() => setLogoError(true)} 
                  />
               ) : (
                  <div className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-[#F59E0B] flex items-center justify-center shadow-lg">
                        <MapPin size={16} className="text-[#003399]" />
                     </div>
                  </div>
               )}
            </div>
            <div className="flex flex-col justify-center drop-shadow-md">
              <h1 className={`font-extrabold tracking-tight text-xl leading-none ${isScrolled ? 'text-[#003399]' : 'text-white'}`}>
                 BENTANG LAMPUNG
              </h1>
            </div>
          </button>

          <div className="flex items-center gap-6">
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="font-bold text-sm transition-colors drop-shadow-md text-[#F59E0B]">
              Beranda
            </button>
            <Link to={ROUTES.PETA_WILAYAH} className={`font-bold text-sm transition-colors drop-shadow-md ${isScrolled ? 'text-[#003399] hover:text-[#F59E0B]' : 'text-white hover:text-[#F59E0B]'}`}>
              Peta Wilayah
            </Link>
            <Link to={ROUTES.PETA_WEBGIS} className={`font-bold text-sm transition-colors drop-shadow-md ${isScrolled ? 'text-[#003399] hover:text-[#F59E0B]' : 'text-white hover:text-[#F59E0B]'}`}>
              Peta WebGIS
            </Link>
            <button onClick={() => handleSearchAction('panduan-section')} className={`font-bold text-sm transition-colors drop-shadow-md ${isScrolled ? 'text-[#003399] hover:text-[#F59E0B]' : 'text-white hover:text-[#F59E0B]'}`}>
              Panduan
            </button>
            <Link to={ROUTES.LOGIN} className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm transition-all shadow-lg ${isScrolled ? 'bg-[#003399] text-white hover:bg-[#F59E0B] hover:text-[#003399]' : 'bg-[#F59E0B] text-[#003399] hover:bg-white'}`}>
               <LogIn size={16} /> Login
            </Link>
          </div>
        </nav>
      </div>

      <section id="hero-section" className="relative w-full h-[750px] flex flex-col items-center justify-center bg-[#003399]">
        {HERO_IMAGES.map((img, idx) => (
          <div 
            key={idx}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${idx === currentHeroImg ? 'opacity-100' : 'opacity-0'}`}
            style={{ backgroundImage: `url('${img}')` }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-[#001133]/70 via-transparent to-[#001133]/40"></div>

        <div className="relative z-10 w-full max-w-5xl mx-auto px-6 text-center mt-[-60px]">
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
             Satu Peta untuk Memahami Lampung
          </h1>
          <p className="text-lg md:text-xl text-white mb-12 max-w-2xl font-semibold mx-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
             Akses informasi wilayah Lampung secara interaktif melalui data dan peta geospasial yang terintegrasi
          </p>
          
          <div className="flex flex-wrap justify-center gap-6">
             <button onClick={() => handleSearchAction('about-section')} className="bg-[#F59E0B] text-[#003399] px-8 py-4 rounded-full font-extrabold hover:bg-white hover:scale-105 transition-all shadow-[0_10px_30px_rgba(245,158,11,0.5)] flex items-center gap-3 text-[15px]">
                Mulai Jelajahi <ArrowRight size={20} />
             </button>
             <Link to={ROUTES.MAP}>
               <button className="bg-transparent border-2 border-white text-white px-8 py-4 rounded-full font-extrabold hover:bg-white hover:text-[#003399] hover:scale-105 transition-all shadow-lg flex items-center gap-3 text-[15px] backdrop-blur-sm">
                  Eksplorasi Peta <MapPin size={20} />
               </button>
             </Link>
          </div>
        </div>

        <div className="absolute bottom-[-2px] left-0 w-full overflow-hidden leading-none z-10 drop-shadow-[0_-5px_15px_rgba(245,158,11,0.4)]">
          <svg className="relative block w-full h-[120px] md:h-[180px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 150" preserveAspectRatio="none">
              <path d="M0,0 Q720,150 1440,0 L1440,150 L0,150 Z" fill="#ffffff"></path>
              <path d="M0,0 Q720,150 1440,0" fill="none" stroke="#F59E0B" strokeWidth="6"></path>
          </svg>
        </div>

        <div ref={searchRef} className="absolute bottom-[40px] md:bottom-[70px] left-1/2 -translate-x-1/2 w-full max-w-2xl px-6 z-30">
          <div className="relative bg-white rounded-full p-2 flex items-center shadow-[0_20px_50px_rgba(0,0,0,0.2)] border-2 border-slate-50">
            <div className="pl-6 pr-2 text-slate-400">
               <Search size={20} />
            </div>
            
            <input 
              type="text" 
              placeholder="Cari tujuan, eksplorasi wilayah, atau bantuan..." 
              value={searchQuery}
              onChange={(e) => {
                 setSearchQuery(e.target.value);
                 setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              className="flex-1 bg-transparent px-2 py-4 outline-none text-slate-700 placeholder:text-slate-400 font-bold text-[15px]"
            />
            
            <button 
              onClick={() => handleSearchAction('eksplorasi-section')} 
              className="bg-[#003399] text-white px-8 py-4 rounded-full hover:bg-[#F59E0B] hover:text-[#003399] transition-all font-extrabold text-[15px] shadow-md ml-2 shrink-0">
              Cari
            </button>

            {showSuggestions && (searchQuery.length > 0 || true) && (
               <div className="absolute top-[110%] left-0 w-full bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden py-2 animate-in fade-in slide-in-from-top-2">
                 {filteredSuggestions.length > 0 ? (
                    filteredSuggestions.map((item, idx) => (
                       <div 
                         key={idx}
                         onClick={() => handleSearchAction(item.id)}
                         className="px-6 py-3 hover:bg-blue-50 cursor-pointer flex items-center gap-3 text-slate-600 hover:text-[#003399] transition-colors"
                       >
                          <Search size={16} className="opacity-50" />
                          <span className="font-bold text-[15px]">{item.text}</span>
                       </div>
                    ))
                 ) : (
                    <div className="px-6 py-4 text-slate-400 text-center text-sm font-semibold">
                       Tidak ada hasil yang cocok.
                    </div>
                 )}
               </div>
            )}
          </div>
        </div>
      </section>

      <section id="about-section" className="bg-white pt-24 pb-32 relative z-20 overflow-hidden">
        
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-white via-white/80 to-transparent z-10 pointer-events-none"></div>
        <div className="absolute top-1/2 right-[-10%] -translate-y-1/2 w-[600px] h-[600px] bg-white rounded-full blur-[100px] z-10 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-6 relative flex flex-col md:flex-row items-center justify-center z-20">
            
            <div className="relative w-full md:w-[60%] z-20 fade-in-section opacity-0 -translate-x-10 transition-all duration-1000 ease-out">
               <div className="bg-gradient-to-br from-[#003399] via-[#002266] to-[#001540] rounded-[2rem] p-10 md:p-14 md:pr-32 shadow-[0_30px_60px_-15px_rgba(0,51,153,0.6)] border border-white/10 relative overflow-hidden backdrop-blur-sm">
                  
                  <div className="absolute -bottom-10 -right-10 opacity-10 pointer-events-none">
                     <img src="/assets/images/logo-colored.png" alt="Watermark" className="w-64 h-64 object-contain filter grayscale mix-blend-overlay" />
                  </div>
                  
                  <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/5 to-transparent pointer-events-none"></div>

                  <h2 className="text-3xl md:text-4xl font-bold text-white mb-6 leading-tight tracking-tight relative z-10">
                     Melihat Lampung dalam satu bentang.
                  </h2>
                  <div className="w-16 h-1 bg-[#F59E0B] rounded-full mb-8 relative z-10 shadow-[0_0_10px_rgba(245,158,11,0.5)]"></div>
                  
                  <p className="text-blue-50/90 text-lg leading-relaxed font-light relative z-10">
                     BENTANG Lampung menghadirkan informasi geospasial dan data wilayah dalam satu platform terpadu, membantu Anda menjelajahi dan memahami karakteristik setiap wilayah di Provinsi Lampung melalui peta yang interaktif dan informatif.
                  </p>
               </div>
            </div>
            
            <div className="relative w-full md:w-[45%] flex justify-center z-30 mt-12 md:mt-0 md:-ml-28 fade-in-section opacity-0 translate-x-10 transition-all duration-1000 ease-out">
               
               <div className="relative w-full max-w-[550px] drop-shadow-[0_25px_50px_rgba(0,0,0,0.2)] group">
                  <LampungMap className="w-full h-full overflow-visible transition-transform duration-700 hover:scale-[1.02]" />
               </div>
            </div>

        </div>
      </section>

      <section id="features-section" className="bg-[#001b5c] py-20 md:py-24 relative overflow-hidden">
         
         <div className="absolute top-0 left-0 w-full overflow-hidden leading-none z-10">
            <svg className="relative block w-full h-[60px] md:h-[120px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 100" preserveAspectRatio="none">
               <path fill="#ffffff" d="M0,0 L1440,0 L1440,40 C960,120 480,-20 0,40 Z"></path>
               <path fill="none" stroke="#F59E0B" strokeWidth="5" d="M0,40 C480,-20 960,120 1440,40" className="drop-shadow-[0_5px_15px_rgba(245,158,11,0.6)]"></path>
            </svg>
         </div>

         <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-[#003399]/40 via-transparent to-transparent pointer-events-none"></div>
         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay pointer-events-none"></div>

         <div className="max-w-7xl mx-auto px-6 relative z-20 mt-8 md:mt-12">
            
            <div className="text-center mb-16 relative">
               <h3 className="text-3xl md:text-4xl lg:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-white tracking-tight mb-6 drop-shadow-lg">
                  Apa yang Bisa Anda Temukan di BENTANG?
               </h3>
               <div className="w-24 h-1.5 bg-[#F59E0B] mx-auto rounded-full shadow-[0_0_15px_rgba(245,158,11,0.6)]"></div>
            </div>

            <div className="grid md:grid-cols-3 gap-8 md:gap-10">
               
               <div className="group relative bg-gradient-to-b from-[#F59E0B] to-[#d97706] p-[1px] rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:shadow-[0_30px_60px_rgba(245,158,11,0.4)] transition-all duration-500 hover:-translate-y-4">
                  <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-125 group-hover:rotate-12 transition-all duration-700">
                     <MapPin size={120} className="text-white" />
                  </div>
                  <div className="bg-gradient-to-br from-[#f59e0b]/95 to-[#c26a04]/95 backdrop-blur-xl h-full w-full rounded-[2.4rem] p-10 relative overflow-hidden flex flex-col justify-between z-10">
                     <div>
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/30 mb-8 shadow-inner">
                           <MapPin size={28} className="text-white" />
                        </div>
                        <h4 className="text-2xl font-black text-white mb-4 leading-tight tracking-wide">Eksplorasi Peta</h4>
                        <p className="text-amber-50/90 font-medium leading-relaxed">
                           Jelajahi wilayah Lampung secara interaktif hingga tingkat kabupaten, kecamatan, dan desa.
                        </p>
                     </div>
                     <div className="mt-10 font-black text-6xl text-white/20 tracking-tighter self-end -mb-4 -mr-2">01</div>
                  </div>
               </div>

               <div className="group relative bg-gradient-to-b from-[#F59E0B] to-[#d97706] p-[1px] rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:shadow-[0_30px_60px_rgba(245,158,11,0.4)] transition-all duration-500 hover:-translate-y-4">
                  <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-125 group-hover:-rotate-12 transition-all duration-700">
                     <Layers size={120} className="text-white" />
                  </div>
                  <div className="bg-gradient-to-br from-[#f59e0b]/95 to-[#c26a04]/95 backdrop-blur-xl h-full w-full rounded-[2.4rem] p-10 relative overflow-hidden flex flex-col justify-between z-10">
                     <div>
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/30 mb-8 shadow-inner">
                           <Layers size={28} className="text-white" />
                        </div>
                        <h4 className="text-2xl font-black text-white mb-4 leading-tight tracking-wide">Profil Wilayah</h4>
                        <p className="text-amber-50/90 font-medium leading-relaxed">
                           Temukan informasi dan karakteristik setiap desa dalam satu tampilan yang lebih lengkap dan terstruktur.
                        </p>
                     </div>
                     <div className="mt-10 font-black text-6xl text-white/20 tracking-tighter self-end -mb-4 -mr-2">02</div>
                  </div>
               </div>

               <div className="group relative bg-gradient-to-b from-[#F59E0B] to-[#d97706] p-[1px] rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:shadow-[0_30px_60px_rgba(245,158,11,0.4)] transition-all duration-500 hover:-translate-y-4">
                  <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-125 group-hover:rotate-12 transition-all duration-700">
                     <Database size={120} className="text-white" />
                  </div>
                  <div className="bg-gradient-to-br from-[#f59e0b]/95 to-[#c26a04]/95 backdrop-blur-xl h-full w-full rounded-[2.4rem] p-10 relative overflow-hidden flex flex-col justify-between z-10">
                     <div>
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/30 mb-8 shadow-inner">
                           <Database size={28} className="text-white" />
                        </div>
                        <h4 className="text-2xl font-black text-white mb-4 leading-tight tracking-wide">Data & Insight</h4>
                        <p className="text-amber-50/90 font-medium leading-relaxed">
                           Pahami kondisi dan potensi wilayah melalui data, statistik, dan visualisasi yang informatif.
                        </p>
                     </div>
                     <div className="mt-10 font-black text-6xl text-white/20 tracking-tighter self-end -mb-4 -mr-2">03</div>
                  </div>
               </div>

            </div>
         </div>

         <div className="absolute bottom-[-1px] left-0 w-full overflow-hidden leading-none z-10 mb-[-2px]">
            <svg className="relative block w-full h-[60px] md:h-[120px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 100" preserveAspectRatio="none">
               <path fill="#ffffff" d="M0,100 L1440,100 L1440,60 C960,-20 480,120 0,60 Z"></path>
               <path fill="none" stroke="#F59E0B" strokeWidth="5" d="M0,60 C480,120 960,-20 1440,60" className="drop-shadow-[0_-5px_15px_rgba(245,158,11,0.6)]"></path>
            </svg>
         </div>
      </section>

      <section id="map-catalog-section" className="bg-[#f8fafc] pt-24 pb-32 relative overflow-hidden">
         <div className="max-w-7xl mx-auto px-6 relative z-20">
            
            <div className="text-center mb-12">
               <p className="text-[#003399] font-bold mb-2 tracking-widest text-sm uppercase">Satu Data Spasial</p>
               <h3 className="text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight">
                  <span className="text-[#F59E0B]">Sekilas</span> Melihat Lampung
               </h3>
            </div>

            <div className="flex justify-center gap-4 mb-10">
               <button 
                 onClick={() => setActiveOverviewTab('peta')}
                 className={`px-10 py-3 rounded-full font-bold transition-transform ${activeOverviewTab === 'peta' ? 'bg-[#003399] text-white shadow-lg shadow-[#003399]/20 hover:scale-105' : 'bg-white text-[#003399] border border-slate-200 shadow-sm hover:bg-slate-50'}`}
               >
                 Peta
               </button>
               <button 
                 onClick={() => setActiveOverviewTab('data')}
                 className={`px-10 py-3 rounded-full font-bold transition-transform ${activeOverviewTab === 'data' ? 'bg-[#003399] text-white shadow-lg shadow-[#003399]/20 hover:scale-105' : 'bg-white text-[#003399] border border-slate-200 shadow-sm hover:bg-slate-50'}`}
               >
                 Data
               </button>
            </div>

             {activeOverviewTab === 'peta' ? (
               <div className="relative bg-white rounded-[2rem] p-4 md:p-8 shadow-xl shadow-slate-200/50 border-4 border-[#F59E0B] group animate-in fade-in zoom-in duration-500">
                  <div className="relative w-full h-[300px] md:h-[500px] bg-slate-50 rounded-2xl overflow-hidden border border-[#F59E0B]/30 z-0">
                     
                     <MapContainer 
                        center={mapConfig.defaultCenter as any} 
                        zoom={mapConfig.defaultZoom} 
                        style={{ height: '100%', width: '100%', zIndex: 0 }} 
                        zoomControl={true} 
                        scrollWheelZoom={true} 
                        doubleClickZoom={true} 
                        dragging={true}
                     >
                        <LayersControl position="bottomleft">
                           <LayersControl.BaseLayer checked name="Citra Satelit">
                              <TileLayer
                                 url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                 attribution="&copy; Esri"
                              />
                           </LayersControl.BaseLayer>
                           <LayersControl.BaseLayer name="Peta Jalan (OSM)">
                              <TileLayer
                                 url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                 attribution="&copy; OpenStreetMap"
                              />
                           </LayersControl.BaseLayer>
                           <LayersControl.BaseLayer name="Peta Topografi">
                              <TileLayer
                                 url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
                                 attribution="&copy; OpenTopoMap"
                              />
                           </LayersControl.BaseLayer>
                        </LayersControl>
                        {cleanKabupatenData && (
                           <GeoJSON 
                              data={cleanKabupatenData} 
                              style={{
                                 color: '#F59E0B',
                                 weight: 2,
                                 fillColor: '#F59E0B',
                                 fillOpacity: 0.1,
                                 opacity: 1,
                              }}
                              onEachFeature={(feature, layer: any) => {
                                if (feature.properties?.reference?.nama) {
                                  layer.bindTooltip(escapeHtml(feature.properties.reference.nama), {
                                    sticky: true,
                                    className: 'leaflet-tooltip-premium'
                                  });
                                  layer.on('mouseover', () => {
                                    layer.setStyle({ fillOpacity: 0.3, weight: 3, color: '#F59E0B' });
                                  });
                                  layer.on('mouseout', () => {
                                    layer.setStyle({ fillOpacity: 0.1, weight: 2, color: '#F59E0B' });
                                  });
                                }
                              }}
                           />
                        )}
                        
                        {markerCenters.map((marker: any) => (
                             <Marker 
                                key={marker.id} 
                                position={marker.center} 
                                icon={hoveredMarkerId === marker.id ? customMarkerIconHover : customMarkerIcon}
                                eventHandlers={{
                                  mouseover: () => setHoveredMarkerId(marker.id),
                                  mouseout: () => setHoveredMarkerId(null),
                                }}
                             >
                                <Tooltip direction="top" offset={[0, -50]} permanent={false}
                                  className="font-bold px-3 py-1 rounded-md border-2 border-[#F59E0B] shadow-xl text-[#003399]">
                                   {marker.nama}
                                </Tooltip>
                             </Marker>
                        ))}
                        
                        <ResetMapControl center={mapConfig.defaultCenter as any} zoom={mapConfig.defaultZoom} />
                     </MapContainer>
                     
                     <Link to={ROUTES.MAP} className="absolute bottom-6 right-6 z-20">
                        <button className="bg-white text-[#003399] w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center shadow-xl hover:scale-110 hover:bg-[#F59E0B] hover:text-white transition-all border border-slate-100 group-hover:animate-bounce pointer-events-auto">
                           <MapPin size={24} />
                        </button>
                     </Link>
                  </div>
                  
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 z-20">
                     <Link to={ROUTES.MAP}>
                        <button className="bg-[#003399] text-white px-8 py-3.5 rounded-full font-bold shadow-xl hover:bg-[#F59E0B] hover:text-[#003399] transition-all duration-300 flex items-center gap-2 text-sm border-4 border-[#f8fafc] group/btn">
                           Lihat Peta Selengkapnya <ArrowRight size={16} className="group-hover/btn:translate-x-1 transition-transform" />
                        </button>
                     </Link>
                  </div>
               </div>
            ) : (
               <div className="mt-8 animate-in fade-in slide-in-from-right-10 duration-500">
                  <div className="flex items-end justify-between mb-8 px-4">
                     <div className="relative">
                        <div className="flex items-center gap-2">
                           <h4 className="text-2xl font-extrabold text-[#003399]">Katalog Data Spasial</h4>
                           <button 
                              onClick={() => setShowCatalogInfo(!showCatalogInfo)}
                              onMouseEnter={() => setShowCatalogInfo(true)}
                              onMouseLeave={() => setShowCatalogInfo(false)}
                              className="text-slate-400 hover:text-[#F59E0B] transition-colors relative"
                           >
                              <Info size={20} />
                           </button>
                        </div>
                        <p className="text-slate-500 font-medium mt-2 text-sm">Eksplorasi data tematik yang tersedia</p>
                        
                        {showCatalogInfo && (
                           <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-100 p-4 z-50 animate-in fade-in slide-in-from-top-2">
                              <h5 className="font-bold text-[#003399] mb-2 text-sm">Tentang Katalog Data</h5>
                              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                                 Katalog ini berisi kumpulan data spasial tematik yang dapat Anda eksplorasi secara interaktif di peta, meliputi infrastruktur, pariwisata, fasilitas kesehatan, dan lainnya.
                              </p>
                              <button 
                                 onClick={() => setShowCatalogInfo(false)}
                                 className="w-full py-2 bg-blue-50 text-[#003399] font-bold text-xs rounded-lg hover:bg-blue-100 transition-colors"
                              >
                                 Dimengerti
                              </button>
                           </div>
                        )}
                  </div>
                  <div className="hidden md:flex gap-2">
                     <button onClick={() => scrollCarousel('left')} className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-[#003399] hover:border-[#003399] transition-colors"><ChevronRight size={18} className="rotate-180" /></button>
                     <button onClick={() => scrollCarousel('right')} className="w-10 h-10 rounded-full bg-[#003399] text-white shadow-lg shadow-[#003399]/30 flex items-center justify-center hover:bg-[#F59E0B] transition-colors"><ChevronRight size={18} /></button>
                  </div>
               </div>

               <div ref={carouselRef} className="flex gap-4 md:gap-6 overflow-x-auto pb-12 snap-x px-4 scroll-smooth" style={{ scrollbarWidth: 'none' }}>
                  {publicDatasets.length > 0 ? publicDatasets.map((dataset, idx) => {
                     let image = "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=400&auto=format&fit=crop";
                     
                     if (dataset.id === 'PARIWISATA') {
                        image = "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?q=80&w=400&auto=format&fit=crop";
                     } else if (dataset.id === 'INFRASTRUKTUR') {
                        image = "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?q=80&w=400&auto=format&fit=crop";
                     } else if (dataset.id === 'FASILITAS_KESEHATAN' || dataset.id === 'FASILITAS_PENDIDIKAN') {
                        image = "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?q=80&w=400&auto=format&fit=crop";
                     } else if (dataset.id === 'PERTANIAN' || dataset.id === 'PRODUKSI' || dataset.id === 'SUMBER_AIR') {
                        image = "https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?q=80&w=400&auto=format&fit=crop";
                     }

                     return (
                        <div key={idx} className="min-w-[280px] md:min-w-[320px] bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/50 snap-center border-2 border-[#F59E0B] group hover:-translate-y-2 transition-all cursor-pointer">
                           <div className="w-full h-40 bg-slate-100 rounded-2xl mb-6 relative overflow-hidden">
                              <img src={image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={dataset.nama} />
                              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-2 rounded-lg text-[#003399]"><Layers size={20}/></div>
                           </div>
                           <h5 className="font-extrabold text-lg text-slate-800 mb-2 group-hover:text-[#F59E0B] transition-colors">{dataset.nama}</h5>
                           <div className="flex items-center justify-between text-slate-500 text-sm font-medium">
                              <span>Total Data:</span>
                              <span className="font-bold text-[#003399]">{dataset.jumlah_data.toLocaleString('id-ID')}</span>
                           </div>
                        </div>
                     );
                  }) : (
                     <div className="w-full text-center py-10 text-slate-500">Memuat katalog data...</div>
                  )}
               </div>
               </div>
            )}
         </div>
      </section>

      <PublicGuideSection
        onOpenPdfModal={() => setShowPdfModal(true)}
        onOpenContactForm={() => setShowContactForm(true)}
      />

      <section id="faq-section" className="relative pt-24 pb-32">
        <div 
          className="absolute inset-0 bg-cover bg-center z-0"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1517454236712-4148b59d99de?auto=format&fit=crop&q=80')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white via-white/80 to-white/40 z-0" />

        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <h3 className="text-4xl md:text-5xl font-extrabold text-slate-900 leading-tight mb-4 drop-shadow-sm">
              Punya Pertanyaan tentang <span className="text-[#003399]">BENTANG?</span>
            </h3>
            <p className="text-slate-600 text-lg max-w-2xl mx-auto leading-relaxed">
              Temukan jawaban untuk pertanyaan yang sering diajukan dan hubungi kami jika butuh bantuan lebih lanjut.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-start">
            <div className="bg-white/90 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-white">
              <FaqAccordion />
            </div>

            <div className="bg-gradient-to-br from-[#001b5c] to-[#003399] p-10 rounded-3xl text-white shadow-2xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-[#F59E0B]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
               <h4 className="text-3xl font-extrabold mb-4 relative z-10">Belum menemukan yang Anda cari?</h4>
               <p className="text-white/80 mb-8 leading-relaxed relative z-10">
                 Tim BENTANG Lampung siap membantu Anda menjawab berbagai pertanyaan mengenai platform geospasial ini.
               </p>
               
               <div className="flex flex-col gap-4 relative z-10">
                 <button 
                   onClick={() => setShowContactForm(true)}
                   className="flex justify-center items-center gap-3 bg-[#F59E0B] text-[#003399] font-extrabold px-8 py-4 rounded-xl hover:bg-yellow-400 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                 >
                   <Mail size={20} /> Kirim Pertanyaan via Form
                 </button>
                  <button
                    type="button"
                    onClick={() => setShowPdfModal(true)}
                    className="flex justify-center items-center gap-3 bg-white/15 backdrop-blur-sm text-white font-extrabold px-8 py-4 rounded-xl border border-white/25 hover:bg-white/25 transition-all"
                  >
                    <FileText size={20} /> Baca Panduan Publik
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadGuidePdf}
                    disabled={isDownloadingPdf}
                    className="flex justify-center items-center gap-3 bg-white/10 backdrop-blur-sm text-white font-extrabold px-8 py-4 rounded-xl border border-white/20 hover:bg-white/20 transition-all disabled:opacity-70 disabled:cursor-wait"
                  >
                    {isDownloadingPdf ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
                    {isDownloadingPdf ? 'Mengunduh PDF...' : 'Unduh Panduan Publik (PDF)'}
                  </button>
               </div>
            </div>
          </div>
        </div>
      </section>

      <footer id="footer-section" className="relative overflow-hidden bg-[#001b5c] text-white pt-10">
        <div className="absolute top-0 left-0 w-full overflow-hidden leading-none z-10 rotate-180">
           <svg className="relative block w-full h-[60px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 100" preserveAspectRatio="none">
              <path fill="#ffffff" d="M0,100 L1440,100 L1440,60 C960,-20 480,120 0,60 Z"></path>
              <path fill="none" stroke="#F59E0B" strokeWidth="6" d="M1440,60 C960,-20 480,120 0,60"></path>
           </svg>
        </div>
        
        <div className="absolute right-0 bottom-0 opacity-[0.04] pointer-events-none select-none overflow-hidden z-0" style={{ height: '350px', width: '350px' }}>
          <img src="/logo-bentang-lampung.png" alt="" className="w-full h-full object-contain" />
        </div>
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, rgba(245,158,11,0.15) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

        <div className="relative z-10 pt-16 pb-0">
          <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-8 pb-10">
            <div className="md:col-span-4">
              <div className="flex items-center gap-4 mb-4">
                <img src="/logo-bentang-lampung.png" alt="Logo BENTANG" className="h-12 w-auto object-contain drop-shadow-md" onError={(e) => { (e.target as any).style.display='none'; }} />
                <div>
                  <h4 className="font-extrabold text-white text-xl tracking-tight leading-none">BENTANG</h4>
                  <span className="text-[#F59E0B] font-bold text-xs tracking-widest uppercase">Lampung</span>
                </div>
              </div>
              <p className="text-white/70 text-sm max-w-sm leading-relaxed mb-6">
                Platform Informasi Geospasial dan Analitik Potensi Wilayah Provinsi Lampung.
              </p>
              <div className="flex gap-4">
                <a href="https://www.instagram.com/diskominfotik.lampung/" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#F59E0B] hover:text-[#001b5c] transition-colors">
                   <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                </a>
                <a href="https://www.facebook.com/diskominfotiklampung" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#F59E0B] hover:text-[#001b5c] transition-colors">
                   <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                </a>
              </div>
            </div>

            <div className="md:col-span-4">
              <h5 className="font-extrabold text-[#F59E0B] mb-5 text-xs tracking-[0.2em] uppercase">Hubungi Kami</h5>
              <ul className="space-y-4 text-sm text-white/70">
                <li className="flex items-start gap-3">
                  <MapPin size={18} className="mt-0.5 text-[#F59E0B] shrink-0" />
                  <span>Jl. WR.Mongonsidi No.69<br/>Teluk Betung, Bandar Lampung</span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone size={18} className="text-[#F59E0B] shrink-0" />
                  <span>(0721) 481107</span>
                </li>
                <li className="flex items-center gap-3">
                  <Mail size={18} className="text-[#F59E0B] shrink-0" />
                  <a href="mailto:diskominfotik@lampungprov.go.id" className="hover:text-white transition-colors">diskominfotik@lampungprov.go.id</a>
                </li>
                <li className="flex items-center gap-3">
                  <Globe size={18} className="text-[#F59E0B] shrink-0" />
                  <a href="https://diskominfotik.lampungprov.go.id/" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">diskominfotik.lampungprov.go.id</a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h5 className="font-extrabold text-[#F59E0B] mb-5 text-xs tracking-[0.2em] uppercase">Eksplorasi</h5>
              <ul className="space-y-3">
                <li><Link to={ROUTES.MAP} className="text-white/70 hover:text-[#F59E0B] transition-colors text-sm font-medium flex items-center gap-2">Peta Interaktif</Link></li>
                <li><Link to={ROUTES.MAP} className="text-white/70 hover:text-[#F59E0B] transition-colors text-sm font-medium flex items-center gap-2">Katalog Data</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h5 className="font-extrabold text-[#F59E0B] mb-5 text-xs tracking-[0.2em] uppercase">Bantuan</h5>
              <ul className="space-y-3">
                <li><a href="#panduan-section" className="text-white/70 hover:text-[#F59E0B] transition-colors text-sm font-medium flex items-center gap-2">Panduan Publik</a></li>
                <li><a href="#faq-section" className="text-white/70 hover:text-[#F59E0B] transition-colors text-sm font-medium flex items-center gap-2">Pusat Bantuan</a></li>
                <li><button onClick={() => setShowContactForm(true)} className="text-white/70 hover:text-[#F59E0B] transition-colors text-sm font-medium flex items-center gap-2">Kirim Pesan</button></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10">
            <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row justify-between items-center gap-6">
              <p className="text-white/40 text-xs uppercase tracking-widest text-center md:text-left">Bagian dari Ekosistem</p>
              <div className="flex gap-6 items-center">
                <img src={logoDiskominfotik} alt="Diskominfotik" className="h-10 w-auto object-contain opacity-80 hover:opacity-100 transition-opacity" />
                <div className="w-px h-6 bg-white/20"></div>
                <img src={logoLampung} alt="Pemprov Lampung" className="h-10 w-auto object-contain opacity-80 hover:opacity-100 transition-opacity" />
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 bg-[#001040]">
            <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-3">
              <span className="text-white/40 text-xs font-medium">© 2026 BENTANG Lampung. Seluruh hak cipta dilindungi.</span>
              <div className="flex gap-6 text-xs font-semibold text-white/40">
                <span className="hover:text-white/70 cursor-default transition-colors">Kebijakan Privasi</span>
                <span className="text-white/20">·</span>
                <span className="hover:text-white/70 cursor-default transition-colors">Ketentuan Penggunaan</span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {showContactForm && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden relative"
            >
              <div className="p-6 sm:p-8">
                <button onClick={() => setShowContactForm(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={24} />
                </button>
                <div className="mb-6">
                  <h3 className="text-2xl font-extrabold text-[#003399]">Hubungi Kami</h3>
                  <p className="text-slate-500 text-sm mt-1">Sampaikan pesan Anda langsung ke admin BENTANG Lampung.</p>
                </div>
                
                <form className="space-y-4" onSubmit={submitContactForm}>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Nama Lengkap</label>
                    <input name="name" type="text" required className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/50 focus:border-[#F59E0B] transition-all" placeholder="Masukkan nama Anda" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Alamat Email</label>
                    <input name="email" type="email" required className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/50 focus:border-[#F59E0B] transition-all" placeholder="email@contoh.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Subjek</label>
                    <input name="subject" type="text" required className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/50 focus:border-[#F59E0B] transition-all" placeholder="Subjek pesan" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Pesan Anda</label>
                    <textarea name="message" required rows={4} className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/50 focus:border-[#F59E0B] transition-all resize-none" placeholder="Tuliskan pesan atau pertanyaan..."></textarea>
                  </div>
                  <button type="submit" disabled={isSubmitting} className="w-full bg-[#003399] hover:bg-[#F59E0B] text-white hover:text-[#003399] font-extrabold py-4 rounded-xl transition-all shadow-md disabled:opacity-70 flex items-center justify-center gap-2">
                    {isSubmitting ? 'Mengirim pesan...' : <><Mail size={18} /> Kirim Pesan</>}
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSuccessModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-8 text-center flex flex-col items-center relative overflow-hidden"
            >
              <div className="w-20 h-20 bg-green-100 text-green-500 rounded-full flex items-center justify-center mb-6">
                 <CheckCircle size={40} />
              </div>
              <h3 className="text-2xl font-extrabold text-slate-800 mb-2">Berhasil Terkirim!</h3>
              <p className="text-slate-500 text-sm font-medium">Pesan Anda telah diteruskan ke admin BENTANG Lampung. Kami akan segera merespons ke email Anda.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPdfModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-5xl h-[90vh] shadow-2xl flex flex-col relative overflow-hidden"
            >
              <div className="flex justify-between items-center p-4 md:p-6 border-b border-slate-100 bg-white z-10">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#003399]/10 flex items-center justify-center text-[#003399]">
                       <FileText size={20} />
                    </div>
                    <h3 className="text-xl font-extrabold text-[#003399]">Panduan Publik BENTANG Lampung</h3>
                 </div>
                 <div className="flex items-center gap-2">
                   <a
                     href={GUIDE_PDF_API_INLINE_URL}
                     target="_blank"
                     rel="noopener noreferrer"
                     className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition-colors"
                   >
                     <ExternalLink size={14} />
                     Buka Tab Baru
                   </a>
                   <button
                     type="button"
                     onClick={handleDownloadGuidePdf}
                     disabled={isDownloadingPdf}
                     className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#003399] hover:bg-[#F59E0B] text-white hover:text-[#001b5c] text-xs font-extrabold transition-colors disabled:opacity-70 disabled:cursor-wait"
                   >
                     {isDownloadingPdf ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                     {isDownloadingPdf ? 'Mengunduh...' : 'Unduh PDF'}
                   </button>
                   <button onClick={() => setShowPdfModal(false)} className="w-10 h-10 flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-colors">
                     <X size={24} />
                   </button>
                 </div>
              </div>
              <div className="flex-1 bg-slate-100 relative">
                 <iframe src={`${GUIDE_PDF_VIEW_URL}#toolbar=1&navpanes=0&view=FitH`} className="w-full h-full border-none" title="Panduan BENTANG Lampung" />
                 <div className="absolute inset-0 pointer-events-none flex items-center justify-center -z-10">
                    <p className="text-slate-400 font-medium flex flex-col items-center gap-2">
                       <FileText size={48} className="opacity-50"/>
                       Memuat Panduan PDF...
                    </p>
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: "Apa itu BENTANG Lampung?",
      a: "BENTANG (Basis Data dan Informasi Spasial Terpadu Lampung) adalah platform informasi geospasial milik Pemerintah Provinsi Lampung yang menyediakan akses terhadap data spasial, profil wilayah, dan analitik potensi wilayah Lampung secara interaktif dan terintegrasi."
    },
    {
      q: "Data apa saja yang tersedia di BENTANG?",
      a: "BENTANG menyediakan berbagai data spasial meliputi batas administrasi (provinsi, kabupaten/kota, kecamatan, desa), data kependudukan, infrastruktur, fasilitas kesehatan, pendidikan, pariwisata, pertanian, dan data tematik lainnya yang terus diperbarui secara berkala."
    },
    {
      q: "Bagaimana cara menemukan suatu wilayah?",
      a: "Anda dapat menggunakan fitur pencarian di halaman peta interaktif. Ketikkan nama kabupaten, kecamatan, atau desa yang ingin Anda cari, lalu klik hasil yang muncul untuk langsung diarahkan ke wilayah tersebut di peta. Anda juga bisa menjelajahi peta secara manual dengan klik dan drag."
    },
    {
      q: "Bagaimana cara menggunakan peta interaktif?",
      a: "Pada peta interaktif, Anda dapat menggeser (drag) peta ke segala arah, memperbesar atau memperkecil tampilan menggunakan roda scroll atau tombol +/-, serta mengklik wilayah untuk melihat informasi detail. Tersedia juga fitur pemilihan basemap (peta dasar) seperti tampilan satelit, peta terang, dan peta gelap."
    },
  ];

  return (
    <div className="space-y-3">
      {faqs.map((faq, idx) => (
        <div
          key={idx}
          className={`border-b border-slate-100 overflow-hidden transition-all duration-300 ${openIdx === idx ? '' : 'hover:border-slate-200'}`}
        >
          <button
            onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
            className="w-full flex items-center justify-between py-4 text-left group"
          >
            <span className={`font-bold text-sm transition-colors pr-4 ${openIdx === idx ? 'text-[#003399]' : 'text-slate-700 group-hover:text-[#003399]'}`}>
              {faq.q}
            </span>
            <div className={`flex-shrink-0 transition-transform duration-300 ${openIdx === idx ? 'text-[#F59E0B] rotate-45' : 'text-slate-400 group-hover:text-[#003399]'}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </div>
          </button>
          <div className={`overflow-hidden transition-all duration-300 ease-in-out ${openIdx === idx ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="pb-5 pt-1">
              <p className="text-slate-500 text-sm leading-relaxed">{faq.a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default LandingPage;
