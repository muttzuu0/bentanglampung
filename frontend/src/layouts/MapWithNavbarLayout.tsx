import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router';
import { LogIn, MapPin, Sun, Moon } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useDarkMode } from '@/hooks/useDarkMode';
import { motion, AnimatePresence } from 'framer-motion';

export function MapWithNavbarLayout() {
  const [logoError, setLogoError] = useState(false);
  const location = useLocation();
  const { isDark, toggleDarkMode } = useDarkMode();

  const isWilayahActive = location.pathname.includes('/peta/wilayah');
  const isWebGisActive = location.pathname.includes('/peta/webgis');

  return (
    <div className={`flex flex-col relative w-full ${isWebGisActive ? 'min-h-screen bg-[#f0f4f8] dark:bg-[#0F2040]' : 'h-screen overflow-hidden'}`}>
      
      {isWebGisActive ? (
        <div className="w-full pt-4 px-4 pb-2 shrink-0 z-[1000]">
          <nav className="w-full flex items-center justify-between bg-white dark:bg-[#1e293b] shadow-md rounded-2xl px-6 py-3 border border-slate-200 dark:border-slate-700 relative">
             <a href="#" onClick={(e) => { e.preventDefault(); window.dispatchEvent(new Event('reset-webgis-map')); }} className="flex items-center gap-3 group">
                <div className="h-8 transition-transform group-hover:scale-105">
                   {!logoError ? (
                     <img src="/logo-bentang-lampung.png" alt="Logo" className="h-full w-auto object-contain" onError={() => setLogoError(true)} />
                   ) : (
                     <div className="w-8 h-8 rounded-full bg-[#F59E0B] flex items-center justify-center shadow-lg"><MapPin size={16} className="text-[#003399]"/></div>
                   )}
                </div>
                <h1 className="font-extrabold tracking-tight text-lg text-[#003399] dark:text-white">PETA BENTANG LAMPUNG</h1>
             </a>

             <div className="flex items-center gap-6">
               <Link to={ROUTES.HOME} className="font-bold text-sm text-[#003399] dark:text-slate-300 hover:text-[#F59E0B] transition-colors">Beranda</Link>
               <Link to={ROUTES.PETA_WILAYAH} className="font-bold text-sm text-[#003399] dark:text-slate-300 hover:text-[#F59E0B] transition-colors">Peta Wilayah</Link>
               <span className="font-bold text-sm text-[#F59E0B]">Peta WebGIS</span>
               <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-[#003399] dark:text-slate-300 transition-colors">
                 {isDark ? <Sun size={18} /> : <Moon size={18} />}
               </button>
               <Link to={ROUTES.LOGIN} className="flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-sm bg-[#003399] text-white hover:bg-[#F59E0B] hover:text-[#003399] shadow-md transition-all hover:shadow-lg">
                 <LogIn size={16} /> Login
               </Link>
             </div>
          </nav>
        </div>
      ) : (
        <div className="absolute top-0 left-0 right-0 z-[1000] transition-all duration-300 ease-out flex justify-center pt-2.5 px-3 pointer-events-none">
           <nav className={`w-full transition-all duration-300 ease-out flex items-center justify-between max-w-4xl bg-white/92 dark:bg-[#0f172a]/92 backdrop-blur-md shadow-lg rounded-full px-5 py-1.5 border border-white/40 dark:border-white/10 pointer-events-auto`}>
             <a href="#" onClick={(e) => { e.preventDefault(); window.dispatchEvent(new Event('reset-webgis-map')); }} className="flex items-center gap-3 group cursor-pointer">
               <div className="flex items-center justify-center transition-all h-8 rounded-xl">
                  {!logoError ? (
                     <img src="/logo-bentang-lampung.png" alt="Logo Bentang Lampung" className="h-full w-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform" onError={() => setLogoError(true)} />
                  ) : (
                     <div className="flex items-center gap-1.5">
                        <div className="w-7 h-7 rounded-full bg-[#F59E0B] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                           <MapPin size={14} className="text-[#003399]" />
                        </div>
                     </div>
                  )}
               </div>
               <div className="flex flex-col justify-center drop-shadow-sm">
                 <h1 className="font-extrabold tracking-tight text-sm md:text-base leading-none text-[#003399] dark:text-white">PETA BENTANG LAMPUNG</h1>
               </div>
             </a>

             <div className="flex items-center gap-3.5">
               <Link to={ROUTES.HOME} className="font-bold text-xs transition-colors drop-shadow-sm text-[#003399] dark:text-slate-200 hover:text-[#F59E0B]">Beranda</Link>
               <Link to={ROUTES.PETA_WILAYAH} className={`font-bold text-xs transition-colors drop-shadow-sm hover:text-[#F59E0B] ${isWilayahActive ? 'text-[#F59E0B]' : 'text-[#003399] dark:text-slate-200'}`}>Peta Wilayah</Link>
               <Link to={ROUTES.PETA_WEBGIS} className={`font-bold text-xs transition-colors drop-shadow-sm hover:text-[#F59E0B] text-[#003399] dark:text-slate-200`}>Peta WebGIS</Link>
               <button onClick={toggleDarkMode} className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors text-[#003399] dark:text-[#F59E0B]">
                 {isDark ? <Sun size={16} /> : <Moon size={16} />}
               </button>
               <Link to={ROUTES.LOGIN} className="flex items-center gap-1.5 px-4 py-1.5 rounded-full font-bold text-xs transition-all shadow-md bg-[#003399] text-white hover:bg-[#F59E0B] hover:text-[#003399]">
                  <LogIn size={13} /> Login
               </Link>
             </div>
          </nav>
        </div>
      )}

      <main className={`flex-1 relative w-full ${isWebGisActive ? 'min-h-[calc(100vh-80px)] flex flex-col' : 'h-full'}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full h-full flex flex-col flex-1"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
