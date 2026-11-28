import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Download,
  FileText,
  Filter,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CAMPUS_IMAGES, DEMO_NOTES } from '../data/assets';
import {
  BRANCHES,
  BookmarkRecord,
  NoteRecord,
  PageRoute,
  SEMESTERS,
  Semester,
  StudentRecord,
} from '../types/campus';
import {
  filterAndSortNotes,
  formatDisplayDate,
  formatFileSize,
  parseTagsInput,
  validatePdfFile,
} from '../utils/campusLogic';
import {
  deleteNote,
  downloadNotePdf,
  toggleNoteBookmark,
  uploadNoteWithPdf,
} from '../lib/campusService';
import { CampusImage } from '../components/InteractivePrimitives';

interface NotesPageProps {
  notes: NoteRecord[];
  bookmarks: BookmarkRecord[];
  currentUserUid: string | null;
  student: StudentRecord | null;
  onNavigate: (page: PageRoute) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
  initialUploadOpen?: boolean;
}

export const NotesPage: React.FC<NotesPageProps> = ({
  notes,
  bookmarks,
  currentUserUid,
  student,
  onNavigate,
  onToast,
  initialUploadOpen = false,
}) => {
  const [search, setSearch] = useState('');
  const [semester, setSemester] = useState<Semester | 'All'>('All');
  const [branch, setBranch] = useState<string>('All');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'trending' | 'title'>('newest');
  const [showDemoSamples, setShowDemoSamples] = useState(true);
  const [showUploadPanel, setShowUploadPanel] = useState(initialUploadOpen);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Upload form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploadBranch, setUploadBranch] = useState<string>(BRANCHES[0]);
  const [uploadSemester, setUploadSemester] = useState<Semester>('First Semester');
  const [subject, setSubject] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bookmarkedNoteIds = useMemo(
    () => new Set(bookmarks.map((b) => b.noteId)),
    [bookmarks]
  );

  const combinedNotes = useMemo(() => {
    if (notes.length > 0) {
      return showDemoSamples ? [...notes, ...DEMO_NOTES] : notes;
    }
    return showDemoSamples ? DEMO_NOTES : [];
  }, [notes, showDemoSamples]);

  const filteredNotes = useMemo(
    () =>
      filterAndSortNotes(combinedNotes, {
        search,
        semester,
        branch,
        subject: subjectFilter,
        sortBy,
      }),
    [combinedNotes, search, semester, branch, subjectFilter, sortBy]
  );

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    const err = validatePdfFile({ name: file.name, type: file.type, size: file.size });
    if (err) {
      setFormErrors((prev) => ({ ...prev, file: err }));
      setSelectedFile(null);
      return;
    }
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next.file;
      return next;
    });
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (title.trim().length < 3) errs.title = 'Enter a descriptive note title (at least 3 characters).';
    if (subject.trim().length < 2) errs.subject = 'Enter the course or subject name (e.g., FoCP CSE-1003).';
    if (!selectedFile) errs.file = 'Select or drop a PDF study document to upload.';

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (!currentUserUid || !student) {
      onToast(
        'info',
        'Sign in required to publish notes',
        'Log in with your verified IIIT Bhopal account to upload study PDFs.'
      );
      onNavigate('auth');
      return;
    }

    setUploading(true);
    setUploadProgress(10);
    try {
      await uploadNoteWithPdf(
        {
          title,
          description,
          branch: uploadBranch,
          semester: uploadSemester,
          subject,
          tags: parseTagsInput(tagsRaw),
          file: selectedFile!,
          authorId: currentUserUid,
          authorName: student.fullName,
          authorScholarNumber: student.scholarNumber,
        },
        (pct) => setUploadProgress(pct)
      );
      onToast('success', 'Study notes published', `"${title.trim()}" is now live for IIIT Bhopal students.`);
      setTitle('');
      setDescription('');
      setSubject('');
      setTagsRaw('');
      setSelectedFile(null);
      setUploadProgress(0);
      setShowUploadPanel(false);
    } catch (error) {
      onToast(
        'error',
        'Upload could not be completed',
        error instanceof Error ? error.message : 'Verify your account and PDF size, then try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (note: NoteRecord) => {
    setDownloadingId(note.id);
    try {
      await downloadNotePdf(note);
      onToast(
        'success',
        note.isDemo ? 'Demonstration preview downloaded' : 'Download started',
        note.fileName
      );
    } catch {
      onToast('error', 'Download failed', 'Could not retrieve this PDF document right now.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleBookmark = async (note: NoteRecord) => {
    if (note.isDemo) {
      onToast(
        'info',
        'Demonstration sample card',
        'Sign in and upload or bookmark live student notes to save them to your dashboard.'
      );
      return;
    }
    if (!currentUserUid) {
      onToast('info', 'Sign in to bookmark notes', 'Bookmarks sync securely to your student dashboard.');
      onNavigate('auth');
      return;
    }
    try {
      const added = await toggleNoteBookmark({
        userId: currentUserUid,
        note,
        isCurrentlyBookmarked: bookmarkedNoteIds.has(note.id),
      });
      onToast(
        'success',
        added ? 'Added to bookmarks' : 'Removed from bookmarks',
        note.title
      );
    } catch {
      onToast('error', 'Bookmark update failed', 'Please verify your sign-in status and try again.');
    }
  };

  const handleDelete = async (note: NoteRecord) => {
    if (!currentUserUid || note.authorId !== currentUserUid) return;
    setDeletingId(note.id);
    try {
      await deleteNote(note.id);
      onToast('success', 'Note deleted', `"${note.title}" has been removed.`);
    } catch {
      onToast('error', 'Could not delete note', 'Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-[#10172A]">
        <CampusImage
          src={CAMPUS_IMAGES.notesLibrary}
          alt="Modern university library desk with engineering notes and laptop"
          fallbackTitle="IIIT Bhopal Notes Sharing"
          className="h-60 sm:h-64 w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#10172A]/95 via-[#10172A]/80 to-[#10172A]/35"
        />
        <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#50D9D0] uppercase">
            Module One · Student Notes Sharing
          </p>
          <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Campus Study Library
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-200 sm:text-base">
                Browse semester-indexed PDF notes, lab manuals, and revision sheets shared across
                CSE, IT, and ECE batches at IIIT Bhopal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUploadPanel((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#7047EB]/30 transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
            >
              {showUploadPanel ? <X className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
              <span>{showUploadPanel ? 'Close Uploader' : 'Upload Study Notes'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Upload Notes Panel */}
      <AnimatePresence>
        {showUploadPanel && (
          <motion.section
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            aria-label="Upload Study Notes"
            className="mt-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-6 sm:p-8 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                  Upload Academic PDF Notes
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Drag and drop a PDF study document (up to 650 KB for instant Firestore sync).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadPanel(false)}
                aria-label="Close upload form"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} noValidate className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Drag and Drop Area */}
              <div className="lg:col-span-5 flex flex-col">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  PDF Document *
                </label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    handleFilePick(e.dataTransfer.files?.[0] || null);
                  }}
                  className={`mt-2 flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                    dragActive
                      ? 'border-[#7047EB] bg-[#7047EB]/10'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#10172A]/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                    className="sr-only"
                    id="pdf-note-file"
                  />
                  {selectedFile ? (
                    <div className="space-y-2">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#50D9D0]/15 text-[#0E9488] dark:text-[#50D9D0]">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white break-all">
                        {selectedFile.name}
                      </p>
                      <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {formatFileSize(selectedFile.size)} · Ready to upload
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-2 text-xs font-semibold text-[#7047EB] dark:text-[#C8B6FF] hover:underline"
                      >
                        Choose another PDF
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#7047EB]/12 text-[#7047EB] dark:text-[#C8B6FF]">
                        <Upload className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                        Drop your PDF here
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        PDF format only · Max 650 KB
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:border-[#7047EB]"
                      >
                        Browse PDF File
                      </button>
                    </>
                  )}
                </div>
                {formErrors.file && (
                  <p role="alert" className="mt-2 text-xs font-medium text-rose-500">
                    {formErrors.file}
                  </p>
                )}
              </div>

              {/* Metadata Inputs */}
              <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="note-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Notes Title *
                  </label>
                  <input
                    id="note-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., CSE-1003 FoCP Pointers & Dynamic Memory Notes"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#7047EB] focus:outline-none"
                  />
                  {formErrors.title && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                      {formErrors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="note-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Subject *
                  </label>
                  <input
                    id="note-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., FoCP (CSE-1003)"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#7047EB] focus:outline-none"
                  />
                  {formErrors.subject && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                      {formErrors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="note-semester" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Semester *
                  </label>
                  <select
                    id="note-semester"
                    value={uploadSemester}
                    onChange={(e) => setUploadSemester(e.target.value as Semester)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="note-branch" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Branch / Department *
                  </label>
                  <select
                    id="note-branch"
                    value={uploadBranch}
                    onChange={(e) => setUploadBranch(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                  >
                    {BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="note-tags" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Tags (comma-separated)
                  </label>
                  <input
                    id="note-tags"
                    type="text"
                    value={tagsRaw}
                    onChange={(e) => setTagsRaw(e.target.value)}
                    placeholder="Mid-Sem, Pointers, Lab"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#7047EB] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="note-description" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Description
                  </label>
                  <textarea
                    id="note-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Summarize chapters, topics, or exam coverage included in these notes..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#7047EB] focus:outline-none"
                  />
                </div>

                {uploading && (
                  <div className="sm:col-span-2">
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span>Syncing PDF to Campus Connect...</span>
                      <span className="font-mono-tabular">{uploadProgress}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-[#7047EB] to-[#50D9D0] transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadPanel(false)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#7047EB]/25 disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? 'Publishing...' : 'Publish Study Notes'}</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Semester Navigation Strip */}
      <div className="mt-8">
        <div className="flex items-center gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Browse by semester">
          {(['All', ...SEMESTERS] as const).map((sem) => {
            const active = semester === sem;
            return (
              <button
                key={sem}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSemester(sem)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#7047EB] text-white shadow-sm shadow-[#7047EB]/30'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] text-slate-600 dark:text-slate-300 hover:border-[#7047EB]/50'
                }`}
              >
                {sem === 'All' ? 'All Semesters' : sem}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Advanced Filters */}
      <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search study notes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, subject, scholar number, or tags..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8F9FC] dark:bg-[#10172A] py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#7047EB] focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by branch"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
          >
            <option value="All">All Branches</option>
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <input
            type="text"
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            placeholder="Subject filter..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#7047EB] focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Sort notes"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'trending' | 'title')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
          >
            <option value="newest">Newest Uploads</option>
            <option value="trending">Trending Notes</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Results Header + Honest Demonstration Content Toggle */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Filter className="h-4 w-4 text-[#7047EB] dark:text-[#C8B6FF]" />
          <span>
            Showing <strong className="font-mono-tabular text-slate-950 dark:text-white">{filteredNotes.length}</strong>{' '}
            {filteredNotes.length === 1 ? 'document' : 'documents'}
            {notes.length === 0 && showDemoSamples ? ' (demonstration catalog preview)' : ''}
          </span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={showDemoSamples}
            onChange={(e) => setShowDemoSamples(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#7047EB]"
          />
          <span>Include clearly labeled demonstration samples</span>
        </label>
      </div>

      {/* Notes Cards Grid */}
      {filteredNotes.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#151F38]/50 px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7047EB]/12 text-[#7047EB] dark:text-[#C8B6FF]">
            <FileText className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-950 dark:text-white">
            No study notes match your current filters
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-300">
            Clear your semester or search filter, or publish the first study note for this subject.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSemester('All');
                setBranch('All');
                setSubjectFilter('');
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => setShowUploadPanel(true)}
              className="rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-2 text-xs font-semibold text-white"
            >
              Upload Study Notes
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredNotes.map((note, idx) => {
            const isBookmarked = bookmarkedNoteIds.has(note.id);
            const isOwner = Boolean(currentUserUid && !note.isDemo && note.authorId === currentUserUid);

            return (
              <motion.article
                key={note.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.24) }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7047EB]/50 hover:shadow-xl hover:shadow-[#7047EB]/10"
              >
                {/* Crisp Document PDF Preview Visual */}
                <div className="relative h-40 overflow-hidden bg-gradient-to-br from-[#10172A] via-[#1B2547] to-[#261E4F] p-5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] font-semibold tracking-wider text-[#50D9D0] uppercase">
                      PDF · {formatFileSize(note.fileSize)}
                    </span>
                    {note.isDemo && (
                      <span className="text-[11px] font-semibold text-[#C8B6FF]">
                        Demonstration Sample
                      </span>
                    )}
                  </div>

                  {/* Stylized miniature paper sheet preview */}
                  <div className="mt-4 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm transition-transform duration-300 group-hover:scale-[1.02]">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-5 w-5 shrink-0 text-[#C8B6FF]" />
                      <p className="truncate font-mono-tabular text-xs font-medium text-white">
                        {note.fileName}
                      </p>
                    </div>
                    <div className="mt-3 space-y-1.5 opacity-60">
                      <div className="h-1.5 w-3/4 rounded-full bg-white/50" />
                      <div className="h-1.5 w-1/2 rounded-full bg-[#50D9D0]/60" />
                    </div>
                  </div>
                </div>

                {/* Card Content */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#7047EB] dark:text-[#C8B6FF]">
                      <span>{note.subject}</span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{note.semester}</span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-bold leading-snug text-slate-950 dark:text-white line-clamp-2">
                      {note.title}
                    </h3>

                    {note.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
                        {note.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>By {note.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{note.authorScholarNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDisplayDate(note.createdAt)}</span>
                    </div>

                    {note.tags.length > 0 && (
                      <p className="mt-2 text-xs text-slate-400 dark:text-slate-500 truncate">
                        {note.tags.join(' · ')}
                      </p>
                    )}
                  </div>

                  {/* Interactive Actions */}
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <button
                      type="button"
                      onClick={() => handleDownload(note)}
                      disabled={downloadingId === note.id}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-transform hover:scale-[1.01] disabled:opacity-60 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>
                        {downloadingId === note.id
                          ? 'Preparing...'
                          : note.isDemo
                            ? 'Download Sample'
                            : `Download (${note.downloadCount})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBookmark(note)}
                      aria-label={
                        isBookmarked ? `Remove bookmark for ${note.title}` : `Bookmark ${note.title}`
                      }
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                        isBookmarked
                          ? 'border-[#7047EB] bg-[#7047EB]/12 text-[#7047EB] dark:text-[#C8B6FF]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#7047EB]'
                      }`}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDelete(note)}
                        disabled={deletingId === note.id}
                        aria-label={`Delete ${note.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
};
