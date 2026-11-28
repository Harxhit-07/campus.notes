import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  SearchCheck,
  Settings,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  BRANCHES,
  BookmarkRecord,
  CampusItemRecord,
  ClaimRequestRecord,
  DashboardTab,
  NoteRecord,
  NotificationRecord,
  PageRoute,
  SEMESTERS,
  Semester,
  StudentRecord,
} from '../types/campus';
import { computeDashboardMetrics, formatDisplayDate } from '../utils/campusLogic';
import {
  deleteCampusItem,
  deleteNote,
  downloadNotePdf,
  markCampusItemResolved,
  markNotificationRead,
  respondToClaimRequest,
  toggleNoteBookmark,
  upsertStudentProfile,
} from '../lib/campusService';
import { AnimatedCounter } from '../components/InteractivePrimitives';

interface DashboardPageProps {
  currentUserUid: string | null;
  student: StudentRecord | null;
  notes: NoteRecord[];
  lostItems: CampusItemRecord[];
  foundItems: CampusItemRecord[];
  bookmarks: BookmarkRecord[];
  claims: ClaimRequestRecord[];
  notifications: NotificationRecord[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigate: (page: PageRoute, options?: { openNoteUpload?: boolean }) => void;
  onLogout: () => Promise<void>;
  onProfileUpdated: (profile: StudentRecord) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const SIDEBAR_ITEMS: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'my-notes', label: 'My Notes', icon: BookOpen },
  { id: 'upload-notes', label: 'Upload Notes', icon: Upload },
  { id: 'bookmarks', label: 'My Bookmarks', icon: Bookmark },
  { id: 'my-lost', label: 'My Lost Reports', icon: Compass },
  { id: 'my-found', label: 'My Found Reports', icon: SearchCheck },
  { id: 'claims', label: 'Claim Requests', icon: CheckCircle2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  currentUserUid,
  student,
  notes,
  lostItems,
  foundItems,
  bookmarks,
  claims,
  notifications,
  theme,
  onToggleTheme,
  onNavigate,
  onLogout,
  onProfileUpdated,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [editName, setEditName] = useState(student?.fullName || '');
  const [editScholar, setEditScholar] = useState(student?.scholarNumber || '');
  const [editBranch, setEditBranch] = useState(student?.branch || BRANCHES[0]);
  const [editSemester, setEditSemester] = useState<Semester>(student?.semester || 'First Semester');
  const [savingProfile, setSavingProfile] = useState(false);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        userId: currentUserUid || '',
        notes,
        lostItems,
        foundItems,
        bookmarks,
        claims,
      }),
    [currentUserUid, notes, lostItems, foundItems, bookmarks, claims]
  );

  const myNotes = useMemo(
    () => notes.filter((n) => !n.isDemo && n.authorId === currentUserUid),
    [notes, currentUserUid]
  );
  const myLost = useMemo(
    () => lostItems.filter((i) => !i.isDemo && i.reporterId === currentUserUid),
    [lostItems, currentUserUid]
  );
  const myFound = useMemo(
    () => foundItems.filter((i) => !i.isDemo && i.reporterId === currentUserUid),
    [foundItems, currentUserUid]
  );

  const unreadNotifications = notifications.filter((n) => !n.read).length;

  // Protected route gate when unauthenticated
  if (!currentUserUid || !student) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-8 sm:p-12 text-center shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7047EB]/15 text-[#7047EB] dark:text-[#C8B6FF]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            Personal Student Dashboard
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Your dashboard displays real-time statistics from your IIIT Bhopal account — uploaded
            study notes, bookmarks, lost &amp; found listings, and private claim requests. Sign in to
            access your workspace.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#7047EB]/25"
            >
              Login / Register with IIIT Bhopal Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Browse Public Notes
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim().length < 2 || editScholar.trim().length < 4) {
      onToast('error', 'Invalid profile details', 'Enter your full name and valid scholar number.');
      return;
    }
    setSavingProfile(true);
    try {
      await upsertStudentProfile({
        uid: currentUserUid,
        fullName: editName,
        scholarNumber: editScholar,
        instituteEmail: student.instituteEmail,
        branch: editBranch,
        semester: editSemester,
      });
      onProfileUpdated({
        ...student,
        fullName: editName.trim(),
        scholarNumber: editScholar.trim().toUpperCase(),
        branch: editBranch,
        semester: editSemester,
      });
      onToast('success', 'Profile updated', 'Your IIIT Bhopal student profile has been saved.');
    } catch {
      onToast('error', 'Update failed', 'Could not save profile changes.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleClaimDecision = async (
    claim: ClaimRequestRecord,
    decision: 'approved' | 'rejected'
  ) => {
    try {
      await respondToClaimRequest({
        claim,
        decision,
        actorId: currentUserUid,
      });
      onToast(
        'success',
        decision === 'approved' ? 'Claim approved' : 'Claim declined',
        `Notification sent to ${claim.claimantName}.`
      );
    } catch {
      onToast('error', 'Action failed', 'Could not update claim status.');
    }
  };

  const activityItems = [
    ...myNotes.map((n) => ({
      id: `act-note-${n.id}`,
      label: `Uploaded study note "${n.title}"`,
      meta: `${n.subject} · ${n.semester}`,
      date: n.createdAt,
    })),
    ...myLost.map((i) => ({
      id: `act-lost-${i.id}`,
      label: `Reported lost item "${i.itemName}"`,
      meta: `${i.location} · ${i.status}`,
      date: i.createdAt,
    })),
    ...myFound.map((i) => ({
      id: `act-found-${i.id}`,
      label: `Reported found item "${i.itemName}"`,
      meta: `${i.location} · ${i.status}`,
      date: i.createdAt,
    })),
    ...claims.map((c) => ({
      id: `act-claim-${c.id}`,
      label:
        c.ownerId === currentUserUid
          ? `Received claim from ${c.claimantName} on "${c.itemName}"`
          : `Submitted claim on "${c.itemName}"`,
      meta: `Status: ${c.status}`,
      date: c.createdAt,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-4 shadow-sm">
            <div className="border-b border-slate-100 dark:border-slate-800 px-3 pb-4 pt-1">
              <p className="font-display text-base font-bold text-slate-950 dark:text-white truncate">
                {student.fullName}
              </p>
              <p className="mt-0.5 font-mono-tabular text-xs font-semibold text-[#7047EB] dark:text-[#50D9D0]">
                {student.scholarNumber}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                {student.semester} · {student.branch}
              </p>
            </div>

            <nav aria-label="Dashboard sections" className="mt-3 flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'upload-notes') {
                        onNavigate('notes', { openNoteUpload: true });
                        return;
                      }
                      setActiveTab(item.id);
                    }}
                    className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-gradient-to-r from-[#7047EB] to-[#3985FF] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'notifications' && unreadNotifications > 0 && (
                      <span className="font-mono-tabular text-[11px] font-bold">
                        {unreadNotifications}
                      </span>
                    )}
                    {item.id === 'claims' && metrics.pendingIncomingClaims > 0 && (
                      <span className="font-mono-tabular text-[11px] font-bold">
                        {metrics.pendingIncomingClaims}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onLogout}
                className="mt-2 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="lg:col-span-9 space-y-6">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <>
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-[#10172A] via-[#17213E] to-[#231B4B] p-6 sm:p-8 text-white">
                <p className="text-xs font-semibold tracking-wider text-[#50D9D0] uppercase">
                  IIIT Bhopal Student Workspace
                </p>
                <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                  Welcome back, {student.fullName}
                </h1>
                <p className="mt-1.5 text-sm text-slate-300">
                  Scholar Number <span className="font-mono-tabular font-semibold text-white">{student.scholarNumber}</span> · {student.branch}
                </p>
              </div>

              {/* Real Database Stat Counters */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[
                  { label: 'Notes Uploaded', value: metrics.notesUploaded },
                  { label: 'Note Downloads', value: metrics.totalDownloadsReceived },
                  { label: 'My Bookmarks', value: metrics.bookmarksCount },
                  { label: 'Lost Item Reports', value: metrics.lostReports },
                  { label: 'Found Item Reports', value: metrics.foundReports },
                  { label: 'Claim Requests', value: metrics.claimRequestsCount },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-5"
                  >
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </p>
                    <div className="mt-2 font-display text-3xl font-bold text-slate-950 dark:text-white">
                      <AnimatedCounter value={stat.value} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Semester Notes Analytics Chart + Recent Activity */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6 xl:col-span-7">
                  <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    Live Campus Notes by Semester
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Real-time document counts from Firestore across Semester 1 through Semester 8.
                  </p>
                  <div className="mt-5 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metrics.semesterBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                        <XAxis
                          dataKey="shortLabel"
                          tick={{ fontSize: 11, fill: '#94A3B8' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: '#94A3B8' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#10172A',
                            borderColor: '#334155',
                            borderRadius: '12px',
                            color: '#F8F9FC',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="count" fill="#7047EB" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6 xl:col-span-5">
                  <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    Recent Activity
                  </h2>
                  {activityItems.length === 0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        No activity recorded yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Upload your first study note or post a campus report to populate your timeline.
                      </p>
                    </div>
                  ) : (
                    <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                      {activityItems.map((act) => (
                        <li key={act.id} className="py-3">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {act.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {act.meta} · {formatDisplayDate(act.date)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}

          {/* MY NOTES TAB */}
          {activeTab === 'my-notes' && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                  My Uploaded Notes ({myNotes.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('notes', { openNoteUpload: true })}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload New</span>
                </button>
              </div>
              {myNotes.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                  You haven&apos;t uploaded any study notes yet.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                  {myNotes.map((note) => (
                    <div key={note.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
                          {note.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {note.subject} · {note.semester} · {note.downloadCount} downloads ·{' '}
                          {formatDisplayDate(note.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => downloadNotePdf(note)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteNote(note.id);
                            onToast('success', 'Note removed', note.title);
                          }}
                          aria-label={`Delete ${note.title}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* BOOKMARKS TAB */}
          {activeTab === 'bookmarks' && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6">
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                My Bookmarks ({bookmarks.length})
              </h2>
              {bookmarks.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                  Save notes from the Share Notes library to access them here anytime.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                  {bookmarks.map((bm) => {
                    const matchedNote = notes.find((n) => n.id === bm.noteId);
                    return (
                      <div key={bm.id} className="flex items-center justify-between gap-4 py-4">
                        <div>
                          <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
                            {bm.noteTitle}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {bm.subject} · {bm.semester}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {matchedNote && (
                            <button
                              type="button"
                              onClick={() => downloadNotePdf(matchedNote)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7047EB] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Download
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              if (matchedNote) {
                                await toggleNoteBookmark({
                                  userId: currentUserUid,
                                  note: matchedNote,
                                  isCurrentlyBookmarked: true,
                                });
                              }
                            }}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* MY LOST / MY FOUND TABS */}
          {(activeTab === 'my-lost' || activeTab === 'my-found') && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                  {activeTab === 'my-lost'
                    ? `My Lost Item Reports (${myLost.length})`
                    : `My Found Item Reports (${myFound.length})`}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('lost-found')}
                  className="rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-2 text-xs font-semibold text-white"
                >
                  Open Lost &amp; Found
                </button>
              </div>
              {(activeTab === 'my-lost' ? myLost : myFound).length === 0 ? (
                <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                  No reports submitted in this category yet.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                  {(activeTab === 'my-lost' ? myLost : myFound).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
                          {item.itemName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {item.category} · {item.location} · Status: {item.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.status === 'open' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await markCampusItemResolved(item);
                              onToast('success', 'Item status updated', item.itemName);
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            {item.kind === 'lost' ? 'Mark Recovered' : 'Mark Returned'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCampusItem(item);
                            onToast('success', 'Listing removed', item.itemName);
                          }}
                          className="rounded-lg border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* CLAIM REQUESTS TAB */}
          {activeTab === 'claims' && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6">
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                In-App Claim Requests ({claims.length})
              </h2>
              {claims.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                  Incoming and outgoing item claim requests will appear here.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {claims.map((claim) => {
                    const isIncoming = claim.ownerId === currentUserUid;
                    return (
                      <div
                        key={claim.id}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8F9FC] dark:bg-[#10172A] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
                            {claim.itemName}
                          </p>
                          <span className="font-mono-tabular text-xs font-semibold uppercase text-[#7047EB] dark:text-[#50D9D0]">
                            {isIncoming ? 'Incoming' : 'Sent'} · {claim.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          Claimant: {claim.claimantName} ({claim.claimantScholarNumber}) · Handoff:{' '}
                          {claim.handoffLocation}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                          Proof: &ldquo;{claim.proofMessage}&rdquo;
                        </p>
                        {isIncoming && claim.status === 'pending' && (
                          <div className="mt-4 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleClaimDecision(claim, 'approved')}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve Claim
                            </button>
                            <button
                              type="button"
                              onClick={() => handleClaimDecision(claim, 'rejected')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
                            >
                              <X className="h-3.5 w-3.5" />
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6">
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                Notifications ({notifications.length})
              </h2>
              {notifications.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                  You&apos;re all caught up. Claim alerts appear here in real time.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.map((notif) => (
                    <div key={notif.id} className="flex items-start justify-between gap-4 py-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-950 dark:text-white">
                          {notif.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                          {notif.message}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatDisplayDate(notif.createdAt)}
                        </p>
                      </div>
                      {!notif.read && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(notif.id)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-[#7047EB] dark:text-[#50D9D0] shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6">
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                Student Profile
              </h2>
              <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="prof-scholar" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Scholar Number
                  </label>
                  <input
                    id="prof-scholar"
                    type="text"
                    value={editScholar}
                    onChange={(e) => setEditScholar(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="prof-branch" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Branch
                  </label>
                  <select
                    id="prof-branch"
                    value={editBranch}
                    onChange={(e) => setEditBranch(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  >
                    {BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prof-sem" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Current Semester
                  </label>
                  <select
                    id="prof-sem"
                    value={editSemester}
                    onChange={(e) => setEditSemester(e.target.value as Semester)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Verified Account Email (Private — Never Shown Publicly)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={student.instituteEmail}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/60 px-3.5 py-2.5 font-mono-tabular text-sm text-slate-500 dark:text-slate-400"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6 space-y-6">
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                Workspace Preferences
              </h2>
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                <div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    Appearance Theme
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Currently using {theme === 'dark' ? 'Deep Midnight Navy (Dark)' : 'Crisp Off-White (Light)'} theme.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  Switch to {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
