import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Menu, Moon, Sun, User, X } from 'lucide-react';
import { PageRoute, StudentRecord } from '../types/campus';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  student: StudentRecord | null;
  isAuthenticated: boolean;
  unreadCount: number;
}

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'notes', label: 'Share Notes' },
  { id: 'lost-found', label: 'Lost & Found' },
  { id: 'dashboard', label: 'My Dashboard' },
  { id: 'about', label: 'About' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  theme,
  onToggleTheme,
  student,
  isAuthenticated,
  unreadCount,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
        scrolled
          ? 'border-b border-slate-200/80 dark:border-slate-800/80 bg-[#F8F9FC]/85 dark:bg-[#10172A]/85 backdrop-blur-xl shadow-sm shadow-slate-900/5'
          : 'border-b border-transparent bg-[#F8F9FC]/60 dark:bg-[#10172A]/60 backdrop-blur-md'
      }`}
    >
      {/* Scroll progress indicator */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-gradient-to-r from-[#7047EB] via-[#3985FF] to-[#50D9D0]"
      />

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          aria-label="Campus Connect Home"
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7047EB] rounded-lg"
        >
          <BrandLogo />
        </button>

        {/* Zone 2: Desktop Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7047EB] ${
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
                {item.id === 'dashboard' && unreadCount > 0 && (
                  <span className="ml-1.5 font-mono-tabular text-xs font-semibold text-[#7047EB] dark:text-[#50D9D0]">
                    ({unreadCount})
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="activeNavUnderline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-[#7047EB] to-[#3985FF]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 transition-colors hover:border-[#7047EB]/60 hover:text-[#7047EB] dark:hover:text-[#C8B6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7047EB]"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.18 }}
              >
                {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
              </motion.span>
            </AnimatePresence>
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#7047EB]/25 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4" />
              <span className="max-w-[130px] truncate">
                {student?.fullName?.split(' ')[0] || 'Dashboard'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick('auth')}
              className="hidden sm:inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#7047EB]/25 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              Login / Register
            </button>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden overflow-hidden border-t border-slate-200 dark:border-slate-800 bg-[#F8F9FC] dark:bg-[#10172A]"
          >
            <nav aria-label="Mobile Navigation" className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4">
              {NAV_ITEMS.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#7047EB]/12 text-[#7047EB] dark:bg-[#7047EB]/20 dark:text-[#C8B6FF]'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'dashboard' && unreadCount > 0 && (
                      <span className="font-mono-tabular text-xs font-semibold text-[#50D9D0]">
                        {unreadCount} new
                      </span>
                    )}
                  </button>
                );
              })}
              <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleNavClick(isAuthenticated ? 'dashboard' : 'auth')}
                  className="w-full rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-[#7047EB]/20"
                >
                  {isAuthenticated
                    ? `Signed in as ${student?.fullName || 'Student'}`
                    : 'Login / Register'}
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
