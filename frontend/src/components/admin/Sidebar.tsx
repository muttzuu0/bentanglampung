import { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { ChevronLeft, LogOut, Loader2, Settings, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils';
import { ADMIN_MENU_GROUPS } from '@/constants';
import { useAuth } from '@/hooks/useAuth';
import logoBentang from '@/assets/images/logo-bentang.png';
interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}
export function Sidebar({ isCollapsed, onToggleCollapse }: SidebarProps) {
  const { user, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const handleLogout = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    await logout();
  };
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const location = useLocation();
  const toggleMenu = (label: string) => {
    setOpenMenus(prev => ({ ...prev, [label]: !prev[label] }));
  };
  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 88 : 280 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={cn(
        'sticky top-0 z-30 flex-shrink-0 flex flex-col h-screen min-h-[100dvh]',
        'bg-[#103B83] shadow-[4px_0_24px_rgba(0,0,0,0.25)] overflow-visible'
      )}
    >
      <button
        onClick={onToggleCollapse}
        className={cn(
          "absolute top-8 -right-3.5 z-40 flex items-center justify-center w-7 h-7 rounded-full",
"bg-[#C28B1E] border border-white/20 text-[#103B83] shadow-lg hover:bg-[#A8781A] transition-all duration-200 group hover:scale-105",
          "focus:outline-none focus:ring-2 focus:ring-[#C28B1E]/50"
        )}
        aria-label={isCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
      >
        <motion.div
          animate={{ rotate: isCollapsed ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          <ChevronLeft
            size={16}
            className="transition-transform duration-300 ease-out"
          />
        </motion.div>
      </button>
      <div className={cn(
        "flex items-center h-[88px] relative z-10 px-6",
        isCollapsed ? "justify-center" : ""
      )}>
        <Link to="/admin/dashboard" className="flex items-center gap-3.5 min-w-0 w-full outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-lg">
          <div className="flex shrink-0 items-center justify-center">
            <motion.img
              src={logoBentang}
              alt="Logo BENTANG"
              animate={{ height: isCollapsed ? 44 : 40 }}
              transition={{ duration: 0.2 }}
              className="w-auto drop-shadow-md"
            />
          </div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col min-w-0"
              >
                <span className="text-[17px] font-extrabold text-white tracking-wide leading-tight truncate drop-shadow-sm">
                  BENTANG
                </span>
                <span className="text-[12px] font-bold text-[#C28B1E] uppercase tracking-widest leading-tight truncate drop-shadow-sm">
                  LAMPUNG
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </Link>
      </div>
      <nav className={cn(
        "flex-1 py-6 space-y-7 relative z-10 custom-scrollbar-light",
        isCollapsed ? "overflow-visible" : "overflow-y-auto overflow-x-hidden"
      )}>
        {ADMIN_MENU_GROUPS.map((group) => (
          <div key={group.label} className="relative">
            <AnimatePresence>
              {!isCollapsed && (
                <motion.p
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginBottom: 10 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.2 }}
                  className="px-6 text-[11px] font-bold uppercase tracking-widest text-[#C28B1E]/80"
                >
                  {group.label}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const hasSubItems = item.subItems && item.subItems.length > 0;
                const isSubItemActive = hasSubItems && item.subItems!.some(sub => location.pathname === sub.path || location.pathname.startsWith(sub.path!));
                const isExpanded = openMenus[item.label] || isSubItemActive;
                const renderInnerContent = (isActive: boolean = false) => (
                  <>
                    {Icon && (
                      <Icon
                        size={isCollapsed ? 22 : 20}
                        className={cn(
                          "shrink-0 transition-transform duration-250 ease-out z-10 relative",
                          isActive || isSubItemActive ? "text-[#F59E0B] drop-shadow-sm" : "text-slate-300 group-hover:text-[#F59E0B] group-hover:scale-110",
                          !isCollapsed && !(isActive || isSubItemActive) && "group-hover:translate-x-0.5"
                        )}
                      />
                    )}
                    <AnimatePresence>
                      {!isCollapsed && (
                        <motion.span
                          initial={{ opacity: 0, x: -5 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -5 }}
                          transition={{ duration: 0.2 }}
                          className={cn(
                            "text-[14px] font-medium tracking-wide truncate transition-colors z-10 relative flex-1",
                            isActive || isSubItemActive ? "font-semibold text-[#F59E0B]" : "text-white/70 group-hover:text-[#F59E0B] group-hover:translate-x-0.5"
                          )}
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {!isCollapsed && hasSubItems && (
                      <ChevronDown 
                        size={16} 
                        className={cn(
                          "shrink-0 transition-transform duration-300 text-white/50",
                          isExpanded ? "rotate-180 text-[#F59E0B]" : ""
                        )}
                      />
                    )}
                  </>
                );
                if (hasSubItems) {
                  return (
                    <div key={item.label} className="w-full relative group/submenu">
                      <button
                        onClick={() => {
                          if (!isCollapsed) toggleMenu(item.label);
                        }}
                        className={cn(
                          'group flex items-center transition-all duration-250 ease-out relative w-full text-left',
                          isCollapsed
                            ? 'justify-center mx-auto w-12 h-12 rounded-xl mb-2'
                            : 'py-3.5 gap-3.5 rounded-none',
                          !isCollapsed && isSubItemActive ? 'pl-6 pr-4 text-[#F59E0B] bg-[#103B83]/30' : !isCollapsed ? 'pl-6 pr-4 mx-4 w-[calc(100%-2rem)] text-slate-300 hover:bg-[#103B83]/20 hover:text-[#F59E0B] rounded-xl' : '',
                          isCollapsed && isSubItemActive ? 'bg-[#103B83]/40 text-[#F59E0B] shadow-sm' : isCollapsed ? 'text-slate-300 hover:bg-white/5 hover:text-white' : ''
                        )}
                      >
                        {renderInnerContent(false)}
                      </button>
                      {isCollapsed && (
                        <div className="absolute left-full top-0 ml-2 w-48 bg-[#061B3F] border border-[#0B3E91]/30 rounded-xl shadow-xl py-2 opacity-0 invisible group-hover/submenu:opacity-100 group-hover/submenu:visible transition-all z-50">
                          <p className="px-4 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1 border-b border-[#0B3E91]/20">
                            {item.label}
                          </p>
                          <div className="space-y-0.5 px-2">
                            {item.subItems!.map((sub) => (
                              <NavLink
                                key={sub.path}
                                to={sub.path!}
                                className={({ isActive }) =>
                                  cn(
                                    'flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors',
                                    isActive ? 'text-[#F59E0B] font-bold bg-[#0B3E91]/30 bentang-nav-active rounded-none' : 'text-slate-300 hover:text-white hover:bg-[#0B3E91]/20'
                                  )
                                }
                              >
                                {({ isActive }) => (
                                  <>
                                    <div className={cn("w-1.5 h-1.5 rounded-full z-10", isActive ? "bg-[#F59E0B]" : "bg-transparent")} />
                                    <span className={cn("z-10 relative", isActive ? "text-[#F59E0B]" : "")}>{sub.label}</span>
                                  </>
                                )}
                              </NavLink>
                            ))}
                          </div>
                        </div>
                      )}
                      <AnimatePresence>
                        {isExpanded && !isCollapsed && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="overflow-hidden"
                          >
                            <div className="pt-1 pb-2 space-y-1 relative">
<div className="absolute left-[31px] top-0 bottom-4 w-px bg-[#0B3E91]/20" />
                               {item.subItems!.map((sub) => (
                                 <NavLink
                                   key={sub.path}
                                   to={sub.path!}
                                   className={({ isActive }) =>
                                     cn(
                                       'group flex items-center relative gap-3 w-full py-2.5 transition-all duration-200',
                                       isActive ? 'pl-[52px] pr-0 bentang-nav-active' : 'pl-[52px] pr-4 mx-4 w-[calc(100%-2rem)] text-slate-300 hover:bg-[#0B3E91]/20 hover:text-white rounded-xl'
                                     )
                                   }
                                 >
                                   {({ isActive }) => (
                                     <>
                                       <div className={cn(
                                         "absolute left-[29px] w-1.5 h-1.5 rounded-full transition-all duration-300 z-10",
                                         isActive ? "bg-[#F59E0B] scale-125" : "bg-slate-500 group-hover:bg-white"
                                       )} />
                                       <span className={cn(
                                         "text-[13px] font-medium z-10 relative truncate",
                                         isActive ? "font-semibold text-[#F59E0B]" : "text-slate-300 group-hover:text-white"
                                       )}>
                                         {sub.label}
                                       </span>
                                     </>
                                   )}
                                 </NavLink>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }
                return (
                  <NavLink
                    key={item.path}
                    to={item.path!}
                    title={isCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center transition-all duration-250 ease-out relative',
                        isCollapsed
                          ? 'justify-center mx-auto w-12 h-12 rounded-xl mb-2'
                          : 'py-3.5 gap-3.5 w-full rounded-none',
                        !isCollapsed && isActive ? 'pl-6 pr-0 bentang-nav-active' : !isCollapsed ? 'pl-6 pr-4 mx-4 w-[calc(100%-2rem)] text-slate-300 hover:bg-[#0B3E91]/20 hover:text-white rounded-xl' : '',
                        isCollapsed && isActive ? 'bg-[#0B3E91]/40 text-[#F59E0B] shadow-sm bentang-nav-active' : isCollapsed ? 'text-slate-300 hover:bg-white/5 hover:text-white' : ''
                      )
                    }
                  >
                    {({ isActive }) => renderInnerContent(isActive)}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 relative z-10 bg-gradient-to-b from-[#0F2D6B] to-[#0A2458] mt-auto">
        <div className={cn(
          "flex items-center transition-all duration-300",
          isCollapsed ? "flex-col py-4 gap-4" : "p-4 gap-3"
        )}>
          <div className="relative group/avatar shrink-0">
            <div className={cn(
              "rounded-full bg-gradient-to-br from-[#1468D6] to-[#0A2458] flex items-center justify-center text-sm font-bold text-white shadow-[0_0_15px_rgba(194,139,30,0.3)] ring-2 ring-[#C28B1E]/60 transition-transform duration-300",
              isCollapsed ? "w-10 h-10 group-hover/avatar:scale-110 cursor-pointer" : "w-10 h-10"
            )}>
              {user?.nama_lengkap ? user.nama_lengkap.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-[#0A2458] rounded-full shadow-[0_0_5px_rgba(52,211,153,0.5)]" />
            {isCollapsed && (
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 bg-slate-800 text-white text-[13px] font-medium rounded-lg opacity-0 invisible group-hover/avatar:opacity-100 group-hover/avatar:visible transition-all whitespace-nowrap shadow-xl z-50">
                {user?.nama_lengkap || 'Administrator'}
              </div>
            )}
          </div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col min-w-0 flex-1"
              >
                <span className="text-[14px] font-bold text-white leading-tight truncate drop-shadow-sm">
                  {user?.nama_lengkap || 'Administrator'}
                </span>
                <span className="text-[12px] font-medium text-[#94A3B8] leading-tight truncate">
                  {user?.roles?.[0]?.nama || 'Administrator'}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Link
                  to="/admin/profile"
                  className="shrink-0 p-2 rounded-lg text-[#94A3B8] hover:bg-white/10 hover:text-white transition-colors"
                  aria-label="Pengaturan Akun"
                >
                  <Settings size={18} />
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className={cn("px-4 pb-4 pt-1", isCollapsed ? "px-2" : "")}>
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className={cn(
              "w-full flex items-center justify-center gap-2 rounded-xl text-[13px] font-medium transition-all duration-200",
              "text-[#94A3B8] border border-transparent hover:border-white/10 hover:bg-white/5 hover:text-white",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              isCollapsed ? "p-3 h-12 w-12 mx-auto" : "py-2.5 px-4"
            )}
            title={isCollapsed ? "Keluar" : undefined}
            aria-label="Keluar"
          >
            {isLoggingOut ? (
              <Loader2 size={18} className="animate-spin text-white" />
            ) : (
              <LogOut size={18} className={cn(!isCollapsed && "ml-[-4px]")} />
            )}
            <AnimatePresence>
              {!isCollapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {isLoggingOut ? 'Sedang keluar...' : 'Keluar'}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
