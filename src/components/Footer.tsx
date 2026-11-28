import React from 'react';
import { BookOpen, Compass, ShieldCheck, GraduationCap } from 'lucide-react';
import { PageRoute } from '../types/campus';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="relative overflow-hidden border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0B1020]">
      {/* Subtle ambient gradient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#7047EB]/50 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 h-56 w-96 rounded-full bg-[#7047EB]/10 blur-3xl dark:bg-[#7047EB]/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-56 w-96 rounded-full bg-[#3985FF]/10 blur-3xl dark:bg-[#3985FF]/15"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Column 1: Brand & Institute Identity */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo />
            <p className="font-display text-xs font-semibold tracking-wider text-[#7047EB] dark:text-[#C8B6FF]">
              CAMPUS CONNECT – IIIT BHOPAL
            </p>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-sm">
              INDIAN INSTITUTE OF INFORMATION TECHNOLOGY BHOPAL — an exclusive digital campus
              platform built for academic notes collaboration and privacy-first lost & found recovery.
            </p>
          </div>

          {/* Column 2: Platform Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Platform
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {[
                { id: 'home' as PageRoute, label: 'Home' },
                { id: 'notes' as PageRoute, label: 'Share Notes' },
                { id: 'lost-found' as PageRoute, label: 'Lost & Found' },
                { id: 'dashboard' as PageRoute, label: 'My Dashboard' },
                { id: 'about' as PageRoute, label: 'About' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.id)}
                    className="hover:text-[#7047EB] dark:hover:text-[#C8B6FF] transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Community Safeguards */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Campus Pillars
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 shrink-0 text-[#7047EB] dark:text-[#C8B6FF]" />
                <span>Semester PDF Archive</span>
              </li>
              <li className="flex items-center gap-2">
                <Compass className="h-4 w-4 shrink-0 text-[#3985FF]" />
                <span>In-App Item Recovery</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#50D9D0]" />
                <span>Zero Public Email Leaks</span>
              </li>
              <li className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 shrink-0 text-[#7047EB] dark:text-[#C8B6FF]" />
                <span>IIIT Bhopal Verified</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Elegant Student Project Credit Card with Subtle Animated Border */}
          <div className="lg:col-span-4">
            <div className="credit-animated-border rounded-2xl p-[1.5px] shadow-lg shadow-[#7047EB]/10">
              <div className="rounded-[14.5px] bg-[#F8F9FC] dark:bg-[#10172A] p-5">
                <p className="text-xs font-semibold tracking-wider text-[#7047EB] dark:text-[#50D9D0]">
                  Academic Project Credit
                </p>
                <p className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                  INDIAN INSTITUTE OF INFORMATION TECHNOLOGY BHOPAL
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Student Name</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                      Harshit Kumawat
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Scholar Number</dt>
                    <dd className="mt-0.5 font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      26U010139
                    </dd>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Subject</dt>
                    <dd className="mt-0.5 font-mono-tabular font-semibold text-[#7047EB] dark:text-[#C8B6FF]">
                      FoCP (CSE-1003)
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 dark:border-slate-800/80 pt-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Campus Connect – IIIT Bhopal. Crafted by Harshit Kumawat (26U010139).
          </p>
          <p>
            Official student portal concept for Indian Institute of Information Technology Bhopal.
          </p>
        </div>
      </div>
    </footer>
  );
};
