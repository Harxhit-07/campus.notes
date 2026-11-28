import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  BookmarkRecord,
  CampusItemRecord,
  ClaimRequestRecord,
  NoteRecord,
  NotificationRecord,
  PageRoute,
  StudentRecord,
  ToastMessage,
} from './types/campus';
import { auth } from './lib/firebase';
import {
  getStudentProfile,
  subscribeFoundItems,
  subscribeLostItems,
  subscribePublicNotes,
  subscribeStudentDirectoryCount,
  subscribeUserBookmarks,
  subscribeUserClaims,
  subscribeUserNotifications,
} from './lib/campusService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo } from './components/BrandLogo';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/InteractivePrimitives';
import { HomePage } from './pages/HomePage';
import { NotesPage } from './pages/NotesPage';
import { LostFoundPage } from './pages/LostFoundPage';
import { DashboardPage } from './pages/DashboardPage';
import { AboutPage } from './pages/AboutPage';
import { AuthPage } from './pages/AuthPage';

function getInitialTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  const stored = window.localStorage.getItem('campus-connect-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [openNotesUploadOnEnter, setOpenNotesUploadOnEnter] = useState(false);
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.location.search.includes('autostart=1');
  });

  // Auth & Student Profile State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false);

  // Live Firestore Catalog State
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [lostItems, setLostItems] = useState<CampusItemRecord[]>([]);
  const [foundItems, setFoundItems] = useState<CampusItemRecord[]>([]);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  // Private Authenticated User State
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [claims, setClaims] = useState<ClaimRequestRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  // Notifications Toast Stack
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: 'success' | 'error' | 'info', title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  // Sync HTML .dark class cleanly
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('campus-connect-theme', theme);
  }, [theme]);

  // Brief branded entrance splash screen
  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 520);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  // Subscribe to public non-PII Firestore collections
  useEffect(() => {
    const unsubNotes = subscribePublicNotes((data) => {
      setNotes(data);
      setCatalogLoaded(true);
    });
    const unsubLost = subscribeLostItems(setLostItems);
    const unsubFound = subscribeFoundItems(setFoundItems);
    const unsubStudents = subscribeStudentDirectoryCount(setStudentCount);

    return () => {
      unsubNotes();
      unsubLost();
      unsubFound();
      unsubStudents();
    };
  }, []);

  // Auth listener + private Firestore subscriptions
  useEffect(() => {
    let unsubBookmarks: (() => void) | null = null;
    let unsubClaims: (() => void) | null = null;
    let unsubNotifs: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      unsubBookmarks?.();
      unsubClaims?.();
      unsubNotifs?.();
      unsubBookmarks = null;
      unsubClaims = null;
      unsubNotifs = null;

      setFirebaseUser(user);

      if (!user) {
        setStudent(null);
        setNeedsProfileCompletion(false);
        setBookmarks([]);
        setClaims([]);
        setNotifications([]);
        return;
      }

      try {
        const profile = await getStudentProfile(user.uid);
        if (profile) {
          setStudent(profile);
          setNeedsProfileCompletion(false);
        } else {
          setStudent(null);
          setNeedsProfileCompletion(true);
        }
      } catch {
        setStudent(null);
        setNeedsProfileCompletion(true);
      }

      unsubBookmarks = subscribeUserBookmarks(user.uid, setBookmarks);
      unsubClaims = subscribeUserClaims(user.uid, setClaims);
      unsubNotifs = subscribeUserNotifications(user.uid, setNotifications);
    });

    return () => {
      unsubAuth();
      unsubBookmarks?.();
      unsubClaims?.();
      unsubNotifs?.();
    };
  }, []);

  const handleNavigate = useCallback(
    (page: PageRoute, options?: { openNoteUpload?: boolean }) => {
      setOpenNotesUploadOnEnter(Boolean(options?.openNoteUpload));
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleLogout = async () => {
    await signOut(auth);
    pushToast('info', 'Signed out', 'You have been logged out of Campus Connect.');
    handleNavigate('home');
  };

  const liveStats = {
    notesShared: notes.length,
    activeStudents: studentCount,
    itemsRecovered:
      lostItems.filter((i) => i.status === 'recovered').length +
      foundItems.filter((i) => i.status === 'returned').length,
    campusConnections:
      notes.reduce((sum, n) => sum + (n.downloadCount || 0), 0) +
      lostItems.length +
      foundItems.length,
    loading: !catalogLoaded,
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-[#F8F9FC] dark:bg-[#10172A] text-slate-900 dark:text-slate-100 transition-colors duration-300">
          {/* Branded Loading Entrance Overlay */}
          <AnimatePresence>
            {showSplash && (
              <motion.div
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28 }}
                className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#10172A] text-white"
              >
                <motion.div
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col items-center gap-3"
                >
                  <BrandLogo className="scale-110" />
                  <p className="font-mono-tabular text-xs tracking-[0.2em] text-[#50D9D0] uppercase">
                    IIIT BHOPAL DIGITAL ECOSYSTEM
                  </p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Top Academic Project Strip */}
          <div className="relative border-b border-[#7047EB]/25 dark:border-[#7047EB]/35 bg-gradient-to-r from-[#EDE9FE] via-[#EFF6FF] to-[#ECFEFF] dark:from-[#141D3A] dark:via-[#1B234A] dark:to-[#11233A]">
            <div className="h-[3px] w-full credit-animated-border" aria-hidden="true" />
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 py-2.5 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Student:
                  </span>
                  <strong className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-[#10172A] dark:text-white bg-gradient-to-r from-[#7047EB]/18 via-[#3985FF]/15 to-[#50D9D0]/18 dark:from-[#7047EB]/45 dark:via-[#3985FF]/35 dark:to-[#50D9D0]/25 px-2.5 py-0.5 rounded-md border-b-2 border-[#7047EB] dark:border-[#50D9D0] shadow-xs">
                    Harshit Kumawat
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Scholar No.:
                  </span>
                  <strong className="font-mono-tabular text-sm sm:text-[15px] font-bold tracking-wide text-[#4C1D95] dark:text-[#50D9D0] bg-[#7047EB]/12 dark:bg-[#3985FF]/22 px-2.5 py-0.5 rounded-md border-b-2 border-[#3985FF] dark:border-[#C8B6FF] shadow-xs">
                    26U010139
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                  ·
                </span>
                <span className="whitespace-nowrap text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Subject:</span>{' '}
                  <strong className="font-mono-tabular font-semibold text-[#0F766E] dark:text-[#C8B6FF]">
                    FoCP (CSE-1003)
                  </strong>
                </span>
              </div>
              <span className="hidden lg:inline font-display text-xs font-semibold tracking-wide text-[#5B2FD6] dark:text-[#C8B6FF] whitespace-nowrap">
                INDIAN INSTITUTE OF INFORMATION TECHNOLOGY BHOPAL
              </span>
            </div>
          </div>

          <Navbar
            currentPage={currentPage}
            onNavigate={handleNavigate}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            student={student}
            isAuthenticated={Boolean(firebaseUser)}
            unreadCount={unreadCount}
          />

          <main className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {currentPage === 'home' && (
                  <HomePage onNavigate={handleNavigate} stats={liveStats} />
                )}

                {currentPage === 'notes' && (
                  <NotesPage
                    notes={notes}
                    bookmarks={bookmarks}
                    currentUserUid={firebaseUser?.uid || null}
                    student={student}
                    onNavigate={handleNavigate}
                    onToast={pushToast}
                    initialUploadOpen={openNotesUploadOnEnter}
                  />
                )}

                {currentPage === 'lost-found' && (
                  <LostFoundPage
                    lostItems={lostItems}
                    foundItems={foundItems}
                    currentUserUid={firebaseUser?.uid || null}
                    student={student}
                    onNavigate={handleNavigate}
                    onToast={pushToast}
                  />
                )}

                {currentPage === 'dashboard' && (
                  <DashboardPage
                    currentUserUid={firebaseUser?.uid || null}
                    student={student}
                    notes={notes}
                    lostItems={lostItems}
                    foundItems={foundItems}
                    bookmarks={bookmarks}
                    claims={claims}
                    notifications={notifications}
                    theme={theme}
                    onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                    onNavigate={handleNavigate}
                    onLogout={handleLogout}
                    onProfileUpdated={setStudent}
                    onToast={pushToast}
                  />
                )}

                {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}

                {currentPage === 'auth' && (
                  <AuthPage
                    currentUserUid={firebaseUser?.uid || null}
                    currentUserEmail={firebaseUser?.email || null}
                    needsProfileCompletion={needsProfileCompletion}
                    onProfileCompleted={(prof) => {
                      setStudent(prof);
                      setNeedsProfileCompletion(false);
                    }}
                    onNavigate={handleNavigate}
                    onToast={pushToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer onNavigate={handleNavigate} />

          <ToastContainer
            toasts={toasts}
            onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          />
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
