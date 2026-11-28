import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileUp,
  SearchCheck,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/assets';
import { PageRoute } from '../types/campus';
import { CampusImage } from '../components/InteractivePrimitives';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const NOTES_WORKFLOW = [
  {
    step: '01',
    title: 'Student Registration',
    description: 'Sign in with your verified IIIT Bhopal identity and bind your official scholar number.',
    icon: UserCheck,
  },
  {
    step: '02',
    title: 'Notes Sharing',
    description: 'Upload structured semester PDFs tagged by subject, branch, and exam unit.',
    icon: FileUp,
  },
  {
    step: '03',
    title: 'Community Learning',
    description: 'Discover, bookmark, and download verified peer study materials before every exam.',
    icon: Users,
  },
];

const LOST_FOUND_WORKFLOW = [
  {
    step: '01',
    title: 'Report Lost Item',
    description: 'Publish a photo, campus location, and item details without exposing private contact info.',
    icon: SearchCheck,
  },
  {
    step: '02',
    title: 'Student Claim Request',
    description: 'Verified peers submit identifying proof and choose a campus handoff desk inside the app.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Item Recovered',
    description: 'Reporter approves the verified claim and marks the item recovered or returned.',
    icon: CheckCircle2,
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-6"
        >
          <p className="text-xs font-semibold tracking-[0.16em] text-[#7047EB] dark:text-[#50D9D0] uppercase">
            About Campus Connect · IIIT Bhopal
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight text-slate-950 dark:text-white sm:text-5xl [text-wrap:balance]">
            CONNECTING STUDENTS. SIMPLIFYING CAMPUS LIFE.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Campus Connect – IIIT Bhopal unifies two everyday student needs into a single,
            fast digital ecosystem for the Indian Institute of Information Technology Bhopal:
            structured academic notes sharing across all eight semesters and a privacy-first Lost
            &amp; Found recovery hub.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#7047EB]/25"
            >
              <BookOpen className="h-4 w-4" />
              <span>Browse Notes</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lost-found')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              <span>Open Lost &amp; Found</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="lg:col-span-6"
        >
          <div className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl">
            <CampusImage
              src={CAMPUS_IMAGES.aboutCampus}
              alt="IIIT Bhopal students collaborating with laptops across the campus courtyard"
              fallbackTitle="IIIT Bhopal Campus Collaboration"
              className="aspect-[16/10] w-full"
              imgClassName="hover:scale-105"
            />
          </div>
        </motion.div>
      </section>

      {/* Two Animated Workflows */}
      <section className="space-y-12">
        {/* Workflow 1: Notes Sharing */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-7 sm:p-10">
          <p className="text-xs font-semibold tracking-wider text-[#7047EB] dark:text-[#C8B6FF] uppercase">
            Academic Learning Flow
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-950 dark:text-white">
            Student Registration → Notes Sharing → Community Learning
          </h2>

          <div className="relative mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Animated connecting gradient line on desktop */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-8 left-[16%] right-[16%] h-[2px] bg-gradient-to-r from-[#7047EB] via-[#3985FF] to-[#50D9D0] opacity-50"
            />
            {NOTES_WORKFLOW.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.1 }}
                  className="relative flex flex-col items-start rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8F9FC] dark:bg-[#10172A] p-6"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#7047EB] to-[#3985FF] text-white shadow-md shadow-[#7047EB]/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 font-mono-tabular text-xs font-semibold text-[#7047EB] dark:text-[#C8B6FF]">
                    Step {item.step}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Workflow 2: Lost & Found */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-7 sm:p-10">
          <p className="text-xs font-semibold tracking-wider text-[#0E9488] dark:text-[#50D9D0] uppercase">
            Campus Recovery Flow
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-950 dark:text-white">
            Report Lost Item → Student Claim Request → Item Recovered
          </h2>

          <div className="relative mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-8 left-[16%] right-[16%] h-[2px] bg-gradient-to-r from-rose-500 via-[#3985FF] to-[#50D9D0] opacity-50"
            />
            {LOST_FOUND_WORKFLOW.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.1 }}
                  className="relative flex flex-col items-start rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8F9FC] dark:bg-[#10172A] p-6"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#3985FF] to-[#50D9D0] text-[#10172A] shadow-md shadow-[#3985FF]/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 font-mono-tabular text-xs font-semibold text-[#3985FF] dark:text-[#50D9D0]">
                    Step {item.step}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Project Information & Credit Card */}
      <section aria-label="Student Project Information">
        <div className="credit-animated-border rounded-3xl p-[2px] shadow-xl shadow-[#7047EB]/15">
          <div className="rounded-[22px] bg-white dark:bg-[#10172A] p-8 sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold tracking-wider text-[#7047EB] dark:text-[#50D9D0] uppercase">
                  Institute &amp; Project Information
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
                  INDIAN INSTITUTE OF INFORMATION TECHNOLOGY BHOPAL
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Built as a production-grade digital campus ecosystem demonstrating full-stack
                  authentication, real-time document synchronization, strict access rules, and
                  accessible visual storytelling.
                </p>
              </div>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8F9FC] dark:bg-[#151F38] p-4">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Student Name</dt>
                  <dd className="mt-1 font-display text-base font-bold text-slate-950 dark:text-white">
                    Harshit Kumawat
                  </dd>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8F9FC] dark:bg-[#151F38] p-4">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Scholar Number</dt>
                  <dd className="mt-1 font-mono-tabular text-base font-bold text-[#7047EB] dark:text-[#C8B6FF]">
                    26U010139
                  </dd>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8F9FC] dark:bg-[#151F38] p-4">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Subject</dt>
                  <dd className="mt-1 font-mono-tabular text-base font-bold text-[#0E9488] dark:text-[#50D9D0]">
                    FoCP (CSE-1003)
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
