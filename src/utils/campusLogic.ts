import {
  BookmarkRecord,
  CampusItemRecord,
  ClaimRequestRecord,
  ItemCategory,
  NoteRecord,
  SEMESTERS,
  Semester,
} from '../types/campus';

export const INSTITUTE_DOMAIN = 'iiitbhopal.ac.in';
export const SCHOLAR_NUMBER_REGEX = /^[A-Za-z0-9]{4,30}$/;
export const INSTITUTE_EMAIL_REGEX = /^[A-Za-z0-9]+@iiitbhopal\.ac\.in$/i;

export interface RegistrationValidationInput {
  fullName: string;
  scholarNumber: string;
  instituteEmail: string;
  password: string;
  confirmPassword: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function normalizeScholarNumber(value: string): string {
  return value.trim().toUpperCase();
}

export function validateInstituteEmailFormat(email: string): boolean {
  return INSTITUTE_EMAIL_REGEX.test(email.trim());
}

export function extractEmailPrefix(email: string): string {
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '';
  return trimmed.slice(0, atIdx).toUpperCase();
}

export function validateInstituteRegistration(input: RegistrationValidationInput): ValidationResult {
  const errors: Record<string, string> = {};
  const name = input.fullName.trim();
  const scholar = normalizeScholarNumber(input.scholarNumber);
  const email = input.instituteEmail.trim().toLowerCase();

  if (name.length < 2 || name.length > 80) {
    errors.fullName = 'Enter your full name (2–80 characters).';
  }

  if (!SCHOLAR_NUMBER_REGEX.test(scholar)) {
    errors.scholarNumber = 'Enter a valid IIIT Bhopal scholar number (e.g., 26U010139).';
  }

  if (!validateInstituteEmailFormat(email)) {
    errors.instituteEmail = `Use your official institute email (scholarnumber@${INSTITUTE_DOMAIN}).`;
  } else if (scholar && extractEmailPrefix(email) !== scholar) {
    errors.instituteEmail = `Email prefix must match scholar number (${scholar.toLowerCase()}@${INSTITUTE_DOMAIN}).`;
  }

  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  }

  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface NotesFilterOptions {
  search: string;
  semester: Semester | 'All';
  branch: string;
  subject: string;
  sortBy: 'newest' | 'trending' | 'title';
}

export function filterAndSortNotes(notes: NoteRecord[], options: NotesFilterOptions): NoteRecord[] {
  const query = options.search.trim().toLowerCase();
  const subjectFilter = options.subject.trim().toLowerCase();

  const filtered = notes.filter((note) => {
    if (options.semester !== 'All' && note.semester !== options.semester) return false;
    if (options.branch !== 'All' && note.branch !== options.branch) return false;
    if (subjectFilter && !note.subject.toLowerCase().includes(subjectFilter)) return false;

    if (query) {
      const haystack = [
        note.title,
        note.description,
        note.subject,
        note.branch,
        note.semester,
        note.authorName,
        note.authorScholarNumber,
        ...note.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'trending') {
      if (b.downloadCount !== a.downloadCount) return b.downloadCount - a.downloadCount;
      return b.createdAt.localeCompare(a.createdAt);
    }
    if (options.sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export interface CampusItemFilterOptions {
  kind: 'all' | 'lost' | 'found';
  category: ItemCategory | 'All';
  location: string;
  search: string;
  status: 'all' | 'open' | 'resolved';
}

export function filterCampusItems(
  items: CampusItemRecord[],
  options: CampusItemFilterOptions
): CampusItemRecord[] {
  const query = options.search.trim().toLowerCase();
  const locFilter = options.location.trim().toLowerCase();

  return items
    .filter((item) => {
      if (options.kind !== 'all' && item.kind !== options.kind) return false;
      if (options.category !== 'All' && item.category !== options.category) return false;
      if (options.status === 'open' && item.status !== 'open') return false;
      if (options.status === 'resolved' && item.status === 'open') return false;
      if (locFilter && locFilter !== 'all' && !item.location.toLowerCase().includes(locFilter)) {
        return false;
      }
      if (query) {
        const haystack = [
          item.itemName,
          item.category,
          item.description,
          item.location,
          item.reporterName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function validatePdfFile(file: { name: string; type: string; size: number }): string | null {
  const isPdfType =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfType) {
    return 'Only PDF documents (.pdf) are accepted for study notes.';
  }
  const maxBytes = 650 * 1024; // 650 KB ensures atomic Firestore persistence under 1MB doc cap
  if (file.size <= 0) {
    return 'The selected PDF file appears to be empty.';
  }
  if (file.size > maxBytes) {
    return 'PDF exceeds the 650 KB instant-sync limit. Please compress the PDF and try again.';
  }
  return null;
}

export function validateImageFile(file: { name: string; type: string; size: number }): string | null {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return 'Upload a JPG, PNG, or WebP photograph.';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'Image must be smaller than 5 MB before compression.';
  }
  return null;
}

export function containsPiiWarning(text: string): boolean {
  const emailRegex = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  const phoneRegex = /(?:\+91[\s-]?)?[6-9]\d{9}/;
  return emailRegex.test(text) || phoneRegex.test(text);
}

export function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const cleaned = part.trim().slice(0, 32);
    if (cleaned && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      result.push(cleaned);
    }
    if (result.length >= 8) break;
  }
  return result;
}

export interface StudentDashboardMetrics {
  notesUploaded: number;
  totalDownloadsReceived: number;
  lostReports: number;
  foundReports: number;
  bookmarksCount: number;
  claimRequestsCount: number;
  pendingIncomingClaims: number;
  semesterBreakdown: { semester: string; shortLabel: string; count: number }[];
}

export function computeDashboardMetrics(params: {
  userId: string;
  notes: NoteRecord[];
  lostItems: CampusItemRecord[];
  foundItems: CampusItemRecord[];
  bookmarks: BookmarkRecord[];
  claims: ClaimRequestRecord[];
}): StudentDashboardMetrics {
  const myNotes = params.notes.filter((n) => !n.isDemo && n.authorId === params.userId);
  const myLost = params.lostItems.filter((i) => !i.isDemo && i.reporterId === params.userId);
  const myFound = params.foundItems.filter((i) => !i.isDemo && i.reporterId === params.userId);
  const myBookmarks = params.bookmarks.filter((b) => b.userId === params.userId);
  const myClaims = params.claims.filter(
    (c) => c.claimantId === params.userId || c.ownerId === params.userId
  );
  const pendingIncomingClaims = params.claims.filter(
    (c) => c.ownerId === params.userId && c.status === 'pending'
  ).length;

  const totalDownloadsReceived = myNotes.reduce((sum, n) => sum + (n.downloadCount || 0), 0);

  const semesterBreakdown = SEMESTERS.map((semester, idx) => ({
    semester,
    shortLabel: `Sem ${idx + 1}`,
    count: params.notes.filter((n) => !n.isDemo && n.semester === semester).length,
  }));

  return {
    notesUploaded: myNotes.length,
    totalDownloadsReceived,
    lostReports: myLost.length,
    foundReports: myFound.length,
    bookmarksCount: myBookmarks.length,
    claimRequestsCount: myClaims.length,
    pendingIncomingClaims,
    semesterBreakdown,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDisplayDate(value: string): string {
  if (!value) return 'Recent';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
