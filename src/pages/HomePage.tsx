import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  GraduationCap,
  SearchCheck,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/assets';
import { PageRoute } from '../types/campus';
import { AnimatedCounter, CampusImage, TiltCard } from '../components/InteractivePrimitives';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  stats: {
    notesShared: number;
    activeStudents: number;
    itemsRecovered: number;
    campusConnections: number;
    loading: boolean;
  };
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, stats }) => {
  const hasRealActivity =
    stats.notesShared > 0 ||
    stats.activeStudents > 0 ||
    stats.itemsRecovered > 0 ||
    stats.campusConnections > 0;

  return (
    <div className="relative overflow-hidden">
      {/* Subtle architectural ambient gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-[520px] w-[520px] rounded-full bg-[#7047EB]/14 blur-[120px] dark:bg-[#7047EB]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 -left-32 h-[440px] w-[440px] rounded-full bg-[#3985FF]/12 blur-[120px] dark:bg-[#3985FF]/18"
      />

      {/* SECTION 1: IMMERSIVE TWO-COLUMN HERO */}
      <section className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-18 lg:pb-24">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-center lg:col-span-6"
          >
            <p className="text-xs font-semibold tracking-[0.18em] text-[#7047EB] dark:text-[#50D9D0] uppercase">
              Exclusive Student Community · IIIT Bhopal
            </p>

            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-slate-950 dark:text-white sm:text-5xl xl:text-[3.5rem] [text-wrap:balance]">
              ONE CAMPUS.
              <br />
              ONE COMMUNITY.
              <br />
              <span className="bg-gradient-to-r from-[#7047EB] via-[#3985FF] to-[#50D9D0] bg-clip-text text-transparent">
                EVERYTHING CONNECTED.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Your exclusive digital campus space to share knowledge, discover study materials, and
              reunite lost belongings with their owners.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="group inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#7047EB]/30 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
              >
                <span>Explore Study Notes</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('lost-found')}
                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 px-6 py-3.5 text-sm font-semibold text-slate-900 dark:text-white backdrop-blur-md transition-colors hover:border-[#3985FF] hover:text-[#3985FF] dark:hover:border-[#50D9D0] dark:hover:text-[#50D9D0] whitespace-nowrap"
              >
                <span>Explore Lost &amp; Found</span>
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>IIIT Bhopal Exclusive</span>
              <span aria-hidden="true">·</span>
              <span>Verified Scholar Accounts</span>
              <span aria-hidden="true">·</span>
              <span>Privacy-First Claims</span>
            </div>
          </motion.div>

          {/* Right Hero Visual Composition */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex items-center lg:col-span-6"
          >
            <div className="relative w-full">
              {/* Subtle glowing network vector overlay behind hero frame */}
              <svg
                aria-hidden="true"
                viewBox="0 0 560 440"
                className="pointer-events-none absolute -inset-4 h-[calc(100%+2rem)] w-[calc(100%+2rem)] opacity-60 dark:opacity-75"
                fill="none"
              >
                <path
                  d="M28 74 C 140 24, 240 28, 340 62"
                  stroke="url(#heroNet1)"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                />
                <path
                  d="M420 390 C 490 340, 520 260, 534 170"
                  stroke="url(#heroNet2)"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                />
                <circle cx="28" cy="74" r="4" fill="#7047EB" />
                <circle cx="534" cy="170" r="4" fill="#50D9D0" />
                <defs>
                  <linearGradient id="heroNet1" x1="28" y1="74" x2="340" y2="62">
                    <stop stopColor="#7047EB" />
                    <stop offset="1" stopColor="#3985FF" />
                  </linearGradient>
                  <linearGradient id="heroNet2" x1="420" y1="390" x2="534" y2="170">
                    <stop stopColor="#3985FF" />
                    <stop offset="1" stopColor="#50D9D0" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Main Editorial Campus Image */}
              <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-900 shadow-2xl shadow-[#10172A]/25 dark:shadow-[#7047EB]/15">
                <CampusImage
                  src={CAMPUS_IMAGES.heroStudents}
                  alt="IIIT Bhopal engineering students collaborating over laptops and study notebooks"
                  fallbackTitle="IIIT Bhopal Student Study Collaboration"
                  className="aspect-[4/3] w-full"
                  imgClassName="hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172A]/45 via-transparent to-transparent"
                />
              </div>

              {/* Floating Document Element 1 (Top-Right) */}
              <div className="animate-float-slow hidden sm:flex absolute -top-5 -right-4 items-center gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-[#151F38]/95 px-4 py-3 shadow-xl backdrop-blur-md">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7047EB]/15 text-[#7047EB] dark:text-[#C8B6FF]">
                  <FileText className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    CSE-1003 FoCP.pdf
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    First Semester · Verified Note
                  </p>
                </div>
              </div>

              {/* Floating Recovery Element 2 (Bottom-Left) */}
              <div className="animate-float-delayed hidden sm:flex absolute -bottom-5 -left-4 items-center gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-[#151F38]/95 px-4 py-3 shadow-xl backdrop-blur-md">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#50D9D0]/15 text-[#0E9488] dark:text-[#50D9D0]">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    In-App Claim Verification
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Zero public email exposure
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: LIVE DATABASE STATISTICS (HONEST REAL COUNTS OR TASTEFUL EMPTY STATE) */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#151F38]/75 p-6 sm:p-8 backdrop-blur-md">
          {stats.loading ? (
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {['Notes Shared', 'Active Students', 'Items Recovered', 'Campus Connections'].map(
                (label) => (
                  <div key={label} className="space-y-2">
                    <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                  </div>
                )
              )}
            </div>
          ) : hasRealActivity ? (
            <div className="grid grid-cols-2 gap-6 divide-y divide-slate-200/70 dark:divide-slate-800/70 sm:divide-y-0 lg:grid-cols-4">
              {[
                { label: 'Notes Shared', value: stats.notesShared, accent: 'text-[#7047EB] dark:text-[#C8B6FF]' },
                { label: 'Active Students', value: stats.activeStudents, accent: 'text-[#3985FF]' },
                { label: 'Items Recovered', value: stats.itemsRecovered, accent: 'text-[#0E9488] dark:text-[#50D9D0]' },
                { label: 'Campus Connections', value: stats.campusConnections, accent: 'text-slate-900 dark:text-white' },
              ].map((stat) => (
                <div key={stat.label} className="pt-4 sm:pt-0">
                  <div className={`font-display text-3xl font-bold sm:text-4xl ${stat.accent}`}>
                    <AnimatedCounter value={stat.value} />
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wider text-[#7047EB] dark:text-[#50D9D0] uppercase">
                  Live Campus Metrics · Database Connected
                </p>
                <h2 className="mt-1.5 font-display text-xl font-bold text-slate-950 dark:text-white">
                  Freshly launched for IIIT Bhopal — zero invented numbers.
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Live counters for Notes Shared, Active Students, Items Recovered, and Campus
                  Connections update automatically as students contribute real records. Be the first
                  to publish a semester PDF or campus listing.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#7047EB]/20 hover:opacity-95 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload First Note
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('lost-found')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#50D9D0] whitespace-nowrap"
                >
                  <SearchCheck className="h-3.5 w-3.5" />
                  Open Lost &amp; Found
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: TWO ENORMOUS INTERACTIVE FEATURE SHOWCASE CARDS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#7047EB] dark:text-[#C8B6FF] uppercase">
            Two Core Campus Modules
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl [text-wrap:balance]">
            Built around how IIIT Bhopal students actually study and help each other.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Card 1: Student Notes Sharing */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
          >
            <TiltCard className="group h-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] shadow-xl shadow-slate-900/5 dark:shadow-black/25">
              <div className="relative overflow-hidden">
                <CampusImage
                  src={CAMPUS_IMAGES.notesLibrary}
                  alt="University library study desk with engineering textbook, handwritten notes, and laptop"
                  fallbackTitle="Student Notes Sharing"
                  className="aspect-[16/10] w-full"
                  imgClassName="group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172A]/80 via-[#10172A]/20 to-transparent"
                />
                <div className="absolute bottom-4 left-6 flex items-center gap-2 text-xs font-semibold tracking-wider text-[#C8B6FF] uppercase">
                  <BookOpen className="h-4 w-4 text-[#50D9D0]" />
                  <span>Student Notes Sharing</span>
                </div>
              </div>

              <div className="flex flex-col justify-between p-7 sm:p-8">
                <div>
                  <h3 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
                    Learn Together. Grow Together.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                    Share notes, discover study materials and make learning easier through your
                    campus community. Filter cleanly across all eight semesters, bookmark essential
                    PDFs, and track downloads from your peers.
                  </p>
                </div>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => onNavigate('notes')}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#7047EB]/25 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <span>Explore Notes</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </TiltCard>
          </motion.div>

          {/* Card 2: Campus Lost & Found */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            <TiltCard className="group h-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] shadow-xl shadow-slate-900/5 dark:shadow-black/25">
              <div className="relative overflow-hidden">
                <CampusImage
                  src={CAMPUS_IMAGES.lostFoundFlatlay}
                  alt="Everyday campus student belongings including backpack, headphones, water bottle, ID card, keys, and notebook"
                  fallbackTitle="Campus Lost and Found"
                  className="aspect-[16/10] w-full"
                  imgClassName="group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172A]/80 via-[#10172A]/20 to-transparent"
                />
                <div className="absolute bottom-4 left-6 flex items-center gap-2 text-xs font-semibold tracking-wider text-[#50D9D0] uppercase">
                  <SearchCheck className="h-4 w-4 text-[#50D9D0]" />
                  <span>Campus Lost &amp; Found</span>
                </div>
              </div>

              <div className="flex flex-col justify-between p-7 sm:p-8">
                <div>
                  <h3 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
                    Lost Something? Find It Here.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                    Report missing belongings, discover found items and help fellow students recover
                    their possessions. Visual item cards and authenticated in-app claim requests
                    keep every student&apos;s contact information private.
                  </p>
                </div>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => onNavigate('lost-found')}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#3985FF] to-[#50D9D0] px-5 py-3 text-sm font-semibold text-[#10172A] shadow-md shadow-[#3985FF]/20 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <span>Explore Lost &amp; Found</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </TiltCard>
          </motion.div>
        </div>
      </section>

      {/* SECTION 4: ARCHITECTURAL CAMPUS BANNER + ABOUT TEASER */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-[#10172A]"
        >
          <CampusImage
            src={CAMPUS_IMAGES.aboutCampus}
            alt="Twilight architectural view of modern Indian technology institute campus with students collaborating"
            fallbackTitle="IIIT Bhopal Campus Community"
            className="h-72 sm:h-80 w-full"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#10172A]/95 via-[#10172A]/75 to-[#10172A]/30"
          />
          <div className="absolute inset-0 flex items-center p-7 sm:p-12">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#50D9D0] uppercase">
                <GraduationCap className="h-4 w-4" />
                <span>Indian Institute of Information Technology Bhopal</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl [text-wrap:balance]">
                Connecting Students. Simplifying Campus Life.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                Designed as a cohesive academic and utility network for IIIT Bhopal — built for
                FoCP (CSE-1003) by Harshit Kumawat (26U010139).
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#10172A] transition-transform hover:scale-[1.02]"
                >
                  <span>Explore How It Works</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  <span>Join Campus Portal</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
};
