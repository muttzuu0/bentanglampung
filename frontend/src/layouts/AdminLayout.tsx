import { useState, useCallback, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router';
import { Sidebar, Topbar } from '@/components/admin';
import { Drawer } from '@/components/ui';
import { useIsMobile } from '@/hooks';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils';
import { ADMIN_MENU_GROUPS } from '@/constants';
import { AlertTriangle } from 'lucide-react';

const STORAGE_KEY = 'bentang-sidebar-collapsed';

function useSidebar() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'true';
  });
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);
  const toggleMobile = useCallback(() => {
    setIsMobileOpen((prev) => !prev);
  }, []);
  const closeMobile = useCallback(() => {
    setIsMobileOpen(false);
  }, []);
  return {
    isCollapsed,
    isMobileOpen,
    toggleCollapse,
    toggleMobile,
    closeMobile,
  } as const;
}

export function AdminLayout() {
  const { isCollapsed, isMobileOpen, toggleCollapse, toggleMobile, closeMobile } = useSidebar();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Listen for the custom fullscreen toggle event from WebGisExplorer
  useEffect(() => {
    const handleSetFullscreen = (e: Event) => {
      const customEvent = e as CustomEvent<boolean>;
      setIsFullscreen(customEvent.detail);
    };
    window.addEventListener('set-map-fullscreen', handleSetFullscreen);
    return () => window.removeEventListener('set-map-fullscreen', handleSetFullscreen);
  }, []);

  return (
    <div className="min-h-screen min-h-[100dvh] bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white flex overflow-hidden transition-colors duration-300">
      {/* Desktop Sidebar */}
      <div className={`transition-all duration-500 ease-in-out ${isFullscreen ? '-ml-[280px] opacity-0' : ''}`}>
        {!isMobile && <Sidebar isCollapsed={isCollapsed} onToggleCollapse={toggleCollapse} />}
      </div>
      {/* Mobile Sidebar Drawer */}
      {isMobile && (
        <Drawer isOpen={isMobileOpen} onClose={closeMobile} position="left" title="Menu BENTANG">
          <nav className="space-y-6 mt-4">
            {ADMIN_MENU_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-surface-400">
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    if (!item.path && !item.subItems) return null;
                    if (item.subItems) {
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center gap-3 px-4 py-2 mt-2 text-sm font-semibold text-surface-900 dark:text-surface-100">
                            {Icon && <Icon size={20} className="text-primary-600 dark:text-primary-400" />}
                            {item.label}
                          </div>
                          <div className="pl-11 space-y-1 border-l border-surface-200 dark:border-surface-700 ml-6">
                            {item.subItems.map((sub) => (
                              <NavLink
                                key={sub.path}
                                to={sub.path!}
                                onClick={closeMobile}
                                className={({ isActive }) =>
                                  cn(
                                    'block px-4 py-2.5 rounded-xl text-sm font-medium transition-all -ml-[1px] border-l-2',
                                    isActive
                                      ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300 dark:border-primary-400'
                                      : 'border-transparent text-surface-600 hover:bg-surface-100 dark:text-surface-400 dark:hover:bg-surface-800',
                                  )
                                }
                              >
                                {sub.label}
                              </NavLink>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path!}
                        onClick={closeMobile}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                            isActive
                              ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                              : 'text-surface-600 hover:bg-surface-100 dark:text-surface-400 dark:hover:bg-surface-800',
                          )
                        }
                      >
                        {Icon && <Icon size={20} />}
                        {item.label}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </Drawer>
      )}
      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col h-screen min-w-0 transition-all duration-500 ease-in-out relative z-10">
        {/* Top Header Bar */}
        <div className={`transition-all duration-500 ease-in-out ${isFullscreen ? '-mt-[80px] opacity-0' : ''}`}>
          <Topbar isMobile={isMobile} toggleMobile={toggleMobile} />
        </div>

        {/* Password Change Warning Banner */}
        {user?.require_password_change && !isFullscreen && (
          <div className="bg-amber-500 text-slate-900 px-6 py-3 flex items-center justify-between shadow-md z-20">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="animate-pulse" />
              <div>
                <p className="text-sm font-bold">Peringatan Keamanan: Harap ganti kata sandi Anda!</p>
                <p className="text-xs font-medium opacity-90">Anda saat ini menggunakan kata sandi sementara dari sistem. Segera ganti di menu Pengaturan Akun demi keamanan.</p>
              </div>
            </div>
            <NavLink to="/admin/profile" className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors shadow-sm">
              Ganti Sekarang
            </NavLink>
          </div>
        )}

        {/* Page Content */}
        <main className={`flex-1 overflow-y-auto custom-scrollbar-light transition-all duration-500 ${isFullscreen ? 'p-0' : 'p-6 lg:p-8'}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
