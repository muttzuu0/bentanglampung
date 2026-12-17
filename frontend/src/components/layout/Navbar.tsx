import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Menu, X, Moon, Sun, LogIn, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils';
import { PUBLIC_NAV_ITEMS, ROUTES } from '@/constants';
import { useDarkMode, useMediaQuery } from '@/hooks';
import { Button } from '@/components/ui';

export function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { isDark, toggleDarkMode } = useDarkMode();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out flex justify-center ${isScrolled ? 'pt-4 px-4' : 'pt-5 px-6 lg:px-12'}`}>
      <nav className={`w-full transition-all duration-500 ease-out flex items-center justify-between ${
          isScrolled 
             ? 'max-w-5xl bg-white/85 dark:bg-surface-900/85 backdrop-blur-md shadow-xl rounded-full px-6 py-2 border border-slate-200/50 dark:border-surface-700/50' 
             : 'max-w-7xl px-0 py-2 bg-transparent'
       }`}>
        
        <Link to="/" className="flex items-center gap-4 cursor-pointer group">
          <div className={`flex items-center justify-center transition-all ${isScrolled ? 'h-10' : 'h-12'} rounded-xl`}>
             <img 
               src="/logo-bentang-lampung.png" 
               alt="Logo Bentang Lampung" 
               className="h-full w-auto object-contain drop-shadow-md group-hover:scale-105 transition-transform" 
               onError={(e: any) => e.target.style.display = 'none'} 
             />
          </div>
        </Link>

        <div className={`hidden md:flex items-center gap-2 lg:gap-6 font-semibold ${isScrolled ? 'text-slate-800 dark:text-slate-200' : 'text-slate-800 dark:text-slate-200'} text-sm`}>
          {PUBLIC_NAV_ITEMS.map((item) => {
            if (!item.path) return null;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'relative px-3 py-2 rounded-lg transition-colors duration-200 hover:text-[#003399] dark:hover:text-[#F59E0B]',
                    isActive ? 'text-[#003399] dark:text-[#F59E0B]' : ''
                  )
                }
                end={item.path === '/'}
              >
                {({ isActive }) => (
                  <>
                    <span className="relative z-10">{item.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="navbar-active-tab"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#003399] dark:bg-[#F59E0B]"
                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={toggleDarkMode}
            className={`p-2 rounded-full transition-colors ${isScrolled ? 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-200/50 dark:text-slate-300 dark:hover:bg-slate-800/50'}`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <Link to={ROUTES.LOGIN} className="hidden md:block">
            <button className="bg-[#003399] hover:bg-[#F59E0B] text-white px-5 py-2 rounded-full font-bold text-sm transition-all shadow-md flex items-center gap-2 group">
              <LogIn size={16} className="group-hover:-translate-x-1 transition-transform" /> LOGIN
            </button>
          </Link>

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-full"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {isMobileMenuOpen && isMobile && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <div className="px-4 py-5 space-y-2 max-h-[80vh] overflow-y-auto">
              <div className="mb-3 px-3 py-1.5 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200/60 dark:border-surface-700/60">
                <p className="text-[11px] font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
                  Menu Navigasi
                </p>
              </div>

              {PUBLIC_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                if (!Icon || !item.path) return null;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-between px-3.5 py-3 text-sm font-medium rounded-xl transition-all',
                        isActive
                          ? 'text-primary-700 bg-primary-50/90 font-semibold dark:text-primary-300 dark:bg-primary-900/40 border border-primary-200/50 dark:border-primary-800/50'
                          : 'text-surface-600 hover:text-surface-900 hover:bg-surface-100/70 dark:text-surface-300 dark:hover:text-surface-100 dark:hover:bg-surface-800/70',
                      )
                    }
                    end={item.path === '/'}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={18} className="text-primary-600 dark:text-primary-400 shrink-0" />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight size={16} className="text-surface-400" />
                  </NavLink>
                );
              })}

              <div className="pt-4 mt-2 border-t border-surface-200 dark:border-surface-700/80">
                <Link to={ROUTES.LOGIN} className="block w-full">
                  <Button
                    variant="primary"
                    size="md"
                    leftIcon={LogIn}
                    className="w-full justify-center bg-primary-700 hover:bg-primary-800 text-white shadow-sm font-semibold tracking-wide uppercase text-xs transition-colors"
                  >
                    Login
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
