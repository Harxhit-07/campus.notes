export type PageRoute = 'home' | 'notes' | 'lost-found' | 'dashboard' | 'about' | 'auth';

export type DashboardTab =
  | 'overview'
  | 'my-notes'
  | 'upload-notes'
  | 'bookmarks'
  | 'my-lost'
  | 'my-found'
  | 'claims'
  | 'notifications'
  | 'profile'
  | 'settings';

export const SEMESTERS = [
  'First Semester',
  'Second Semester',
  'Third Semester',
  'Fourth Semester',
  'Fifth Semester',
  'Sixth Semester',
  'Seventh Semester',
  'Eighth Semester',
] as const;

export type Semester = (typeof SEMESTERS)[number];

export const BRANCHES = [
  'Computer Science & Engineering (CSE)',
  'Information Technology (IT)',
  'Electronics & Communication (ECE)',
  'First Year Common Core',
] as const;

export const ITEM_CATEGORIES = [
  'Electronics',
  'Books & Notebooks',
  'ID Cards',
  'Wallets',
  'Keys',
  'Bags',
  'Clothing',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface StudentRecord {
  uid: string;
  fullName: string;
  scholarNumber: string;
  instituteEmail: string;
  branch: string;
  semester: Semester;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentPublicProfile {
  uid: string;
  displayName: string;
  scholarNumber: string;
  branch: string;
  semester: Semester;
}

export interface NoteRecord {
  id: string;
  title: string;
  description: string;
  branch: string;
  semester: Semester;
  subject: string;
  tags: string[];
  fileName: string;
  fileSize: number;
  fileStorage: 'firestore' | 'storage';
  fileUrl: string;
  authorId: string;
  authorName: string;
  authorScholarNumber: string;
  downloadCount: number;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface CampusItemRecord {
  id: string;
  kind: 'lost' | 'found';
  itemName: string;
  category: ItemCategory;
  description: string;
  location: string;
  incidentDate: string;
  imageUrl: string;
  extraInfo: string;
  status: 'open' | 'recovered' | 'returned';
  reporterId: string;
  reporterName: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface BookmarkRecord {
  id: string;
  userId: string;
  noteId: string;
  noteTitle: string;
  subject: string;
  semester: Semester;
  createdAt: string;
}

export interface ClaimRequestRecord {
  id: string;
  itemId: string;
  itemType: 'lost' | 'found';
  itemName: string;
  ownerId: string;
  claimantId: string;
  claimantName: string;
  claimantScholarNumber: string;
  proofMessage: string;
  handoffLocation: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  actorId: string;
  type: 'claim_received' | 'claim_approved' | 'claim_rejected';
  title: string;
  message: string;
  read: boolean;
  relatedItemId: string;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
