import { Link } from 'react-router';
import { MapPin, Mail, Phone, Globe, ChevronRight, Layers, Database } from 'lucide-react';
import { ROUTES } from '@/constants';

export function Footer() {
  return (
    <footer id="footer-section" className="relative overflow-hidden bg-[#001b5c] text-white pt-10 mt-auto">
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-none z-10 rotate-180">
         <svg className="relative block w-full h-[60px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 100" preserveAspectRatio="none">
            <path fill="#f8fafc" d="M0,0 L1440,0 L1440,50 C1140,100 300,100 0,50 Z"></path>
         </svg>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-16 pb-12 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          <div className="space-y-6">
            <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl w-fit border border-white/10 backdrop-blur-sm">
               <img src="/logo-bentang-lampung.png" alt="Bentang Lampung" className="h-10 w-auto bg-white/80 rounded px-2" onError={(e: any) => e.target.style.display = 'none'} />
               <div className="w-px h-8 bg-white/20"></div>
               <img src="/logo-lampung.png" alt="Provinsi Lampung" className="h-10 w-auto" onError={(e: any) => e.target.style.display = 'none'} />
               <div className="w-px h-8 bg-white/20"></div>
               <img src="/logo-diskominfotik.png" alt="Diskominfotik" className="h-10 w-auto" onError={(e: any) => e.target.style.display = 'none'} />
            </div>
            <p className="text-blue-200 text-sm leading-relaxed">
              BENTANG Lampung adalah platform inovasi geospasial terintegrasi untuk mendukung pengambilan keputusan strategis dan perencanaan wilayah yang akurat.
            </p>
            <div className="flex gap-4 pt-2">
              <a href="#" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#F59E0B] transition-colors"><Globe size={18} /></a>
              <a href="#" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#F59E0B] transition-colors"><Mail size={18} /></a>
              <a href="#" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#F59E0B] transition-colors"><Phone size={18} /></a>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-6 text-[#F59E0B] flex items-center gap-2">
              <Layers size={20} /> Navigasi
            </h3>
            <ul className="space-y-3">
              {[
                { name: 'Beranda Utama', path: ROUTES.HOME },
                { name: 'Peta Wilayah', path: ROUTES.PETA_WILAYAH },
                { name: 'Peta WebGIS', path: ROUTES.PETA_WEBGIS },
              ].map((link, idx) => (
                <li key={idx}>
                  <Link to={link.path} className="text-blue-200 hover:text-white flex items-center gap-2 group transition-colors text-sm">
                     <ChevronRight size={14} className="text-[#F59E0B] opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                     {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-6 text-[#F59E0B] flex items-center gap-2">
              <MapPin size={20} /> Hubungi Kami
            </h3>
            <ul className="space-y-4 text-blue-200 text-sm">
              <li className="flex gap-3">
                <MapPin size={18} className="text-[#F59E0B] shrink-0 mt-1" />
                <span>Diskominfotik Provinsi Lampung<br/>Jl. RW Monginsidi No.69, Teluk Betung, Bandar Lampung</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone size={18} className="text-[#F59E0B] shrink-0" />
                <span>(0721) 481100</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={18} className="text-[#F59E0B] shrink-0" />
                <span>info@lampungprov.go.id</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-6 text-[#F59E0B] flex items-center gap-2">
              <Database size={20} /> Terintegrasi
            </h3>
            <p className="text-blue-200 text-sm mb-4">
              BENTANG Lampung terintegrasi dengan basis data kependudukan, perizinan, dan perpajakan daerah untuk kemudahan analisis lintas sektor.
            </p>
            <div className="bg-[#002b80] p-4 rounded-xl border border-white/10 flex items-center justify-between group cursor-pointer hover:border-[#F59E0B]/50 transition-colors">
              <div>
                <div className="text-xs text-blue-300 font-bold mb-1">DATA KATALOG</div>
                <div className="font-extrabold text-sm group-hover:text-[#F59E0B] transition-colors">Jelajahi Data Spasial &rarr;</div>
              </div>
              <Database size={24} className="text-white/20 group-hover:text-[#F59E0B]/50" />
            </div>
          </div>

        </div>
        
        <div className="border-t border-white/10 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between text-blue-300 text-xs text-center md:text-left">
          <p>&copy; {new Date().getFullYear()} BENTANG Provinsi Lampung. Seluruh Hak Cipta Dilindungi.</p>
          <div className="flex gap-4 mt-4 md:mt-0">
            <Link to="#" className="hover:text-white transition-colors">Kebijakan Privasi</Link>
            <Link to="#" className="hover:text-white transition-colors">Syarat Ketentuan</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
