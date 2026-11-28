import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BookmarkRecord,
  CampusItemRecord,
  ClaimRequestRecord,
  ItemCategory,
  NoteRecord,
  NotificationRecord,
  SEMESTERS,
  Semester,
  StudentRecord,
} from '../types/campus';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function generateId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIndex = res.indexOf(',');
      resolve(commaIndex >= 0 ? res.slice(commaIndex + 1) : res);
    };
    reader.onerror = () => reject(new Error('Could not read file payload.'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageToDataUrl(file: File, maxWidth = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUrl.length > 420_000) {
          resolve(canvas.toDataURL('image/jpeg', 0.55));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function getStudentProfile(uid: string): Promise<StudentRecord | null> {
  const path = `students/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'students', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid,
      fullName: d.fullName,
      scholarNumber: d.scholarNumber,
      instituteEmail: d.instituteEmail,
      branch: d.branch,
      semester: d.semester,
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertStudentProfile(profile: {
  uid: string;
  fullName: string;
  scholarNumber: string;
  instituteEmail: string;
  branch: string;
  semester: Semester;
  isUpdate?: boolean;
}): Promise<void> {
  const path = `students/${profile.uid}`;
  try {
    const existing = await getDoc(doc(db, 'students', profile.uid));
    const batch = writeBatch(db);
    const studentRef = doc(db, 'students', profile.uid);
    const publicRef = doc(db, 'student_profiles', profile.uid);
    const now = serverTimestamp();

    if (existing.exists()) {
      batch.update(studentRef, {
        fullName: profile.fullName.trim().slice(0, 80),
        scholarNumber: profile.scholarNumber.trim().toUpperCase().slice(0, 30),
        branch: profile.branch.trim().slice(0, 60),
        semester: profile.semester,
        updatedAt: now,
      });
      batch.update(publicRef, {
        displayName: profile.fullName.trim().slice(0, 80),
        scholarNumber: profile.scholarNumber.trim().toUpperCase().slice(0, 30),
        branch: profile.branch.trim().slice(0, 60),
        semester: profile.semester,
        updatedAt: now,
      });
    } else {
      batch.set(studentRef, {
        uid: profile.uid,
        fullName: profile.fullName.trim().slice(0, 80),
        scholarNumber: profile.scholarNumber.trim().toUpperCase().slice(0, 30),
        instituteEmail: profile.instituteEmail.trim().toLowerCase().slice(0, 160),
        branch: profile.branch.trim().slice(0, 60),
        semester: profile.semester,
        createdAt: now,
        updatedAt: now,
      });
      batch.set(publicRef, {
        uid: profile.uid,
        displayName: profile.fullName.trim().slice(0, 80),
        scholarNumber: profile.scholarNumber.trim().toUpperCase().slice(0, 30),
        branch: profile.branch.trim().slice(0, 60),
        semester: profile.semester,
        createdAt: now,
        updatedAt: now,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePublicNotes(onData: (notes: NoteRecord[]) => void): () => void {
  const q = query(collection(db, 'notes'), where('semester', 'in', [...SEMESTERS]));
  return onSnapshot(
    q,
    (snap) => {
      const items: NoteRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: d.title,
          description: d.description ?? '',
          branch: d.branch,
          semester: d.semester,
          subject: d.subject,
          tags: Array.isArray(d.tags) ? d.tags : [],
          fileName: d.fileName,
          fileSize: Number(d.fileSize || 0),
          fileStorage: d.fileStorage === 'storage' ? 'storage' : 'firestore',
          fileUrl: d.fileUrl ?? '',
          authorId: d.authorId,
          authorName: d.authorName,
          authorScholarNumber: d.authorScholarNumber,
          downloadCount: Number(d.downloadCount || 0),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      console.error('Notes subscription error:', error);
      onData([]);
    }
  );
}

export function subscribeStudentDirectoryCount(onCount: (count: number) => void): () => void {
  const q = query(collection(db, 'student_profiles'), where('semester', 'in', [...SEMESTERS]));
  return onSnapshot(
    q,
    (snap) => onCount(snap.size),
    () => onCount(0)
  );
}

export function subscribeLostItems(onData: (items: CampusItemRecord[]) => void): () => void {
  const q = query(collection(db, 'lost_items'), where('status', 'in', ['open', 'recovered']));
  return onSnapshot(
    q,
    (snap) => {
      const items: CampusItemRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          kind: 'lost',
          itemName: d.itemName,
          category: d.category,
          description: d.description,
          location: d.location,
          incidentDate: d.incidentDate,
          imageUrl: d.imageUrl ?? '',
          extraInfo: d.claimInfo ?? '',
          status: d.status === 'recovered' ? 'recovered' : 'open',
          reporterId: d.reporterId,
          reporterName: d.reporterName,
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      onData(items);
    },
    () => onData([])
  );
}

export function subscribeFoundItems(onData: (items: CampusItemRecord[]) => void): () => void {
  const q = query(collection(db, 'found_items'), where('status', 'in', ['open', 'returned']));
  return onSnapshot(
    q,
    (snap) => {
      const items: CampusItemRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          kind: 'found',
          itemName: d.itemName,
          category: d.category,
          description: d.description,
          location: d.location,
          incidentDate: d.incidentDate,
          imageUrl: d.imageUrl ?? '',
          extraInfo: d.additionalInfo ?? '',
          status: d.status === 'returned' ? 'returned' : 'open',
          reporterId: d.reporterId,
          reporterName: d.reporterName,
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      onData(items);
    },
    () => onData([])
  );
}

export function subscribeUserBookmarks(
  uid: string,
  onData: (bookmarks: BookmarkRecord[]) => void
): () => void {
  const q = query(collection(db, 'bookmarks'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: d.userId,
            noteId: d.noteId,
            noteTitle: d.noteTitle,
            subject: d.subject,
            semester: d.semester,
            createdAt: tsToIso(d.createdAt),
          };
        })
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bookmarks');
    }
  );
}

export function subscribeUserClaims(
  uid: string,
  onData: (claims: ClaimRequestRecord[]) => void
): () => void {
  let sent: ClaimRequestRecord[] = [];
  let received: ClaimRequestRecord[] = [];

  const emit = () => {
    const map = new Map<string, ClaimRequestRecord>();
    for (const item of [...sent, ...received]) {
      map.set(item.id, item);
    }
    onData(Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  };

  const mapDoc = (docSnap: { id: string; data: () => Record<string, unknown> }): ClaimRequestRecord => {
    const d = docSnap.data();
    return {
      id: docSnap.id,
      itemId: String(d.itemId),
      itemType: d.itemType === 'lost' ? 'lost' : 'found',
      itemName: String(d.itemName),
      ownerId: String(d.ownerId),
      claimantId: String(d.claimantId),
      claimantName: String(d.claimantName),
      claimantScholarNumber: String(d.claimantScholarNumber),
      proofMessage: String(d.proofMessage),
      handoffLocation: String(d.handoffLocation),
      status:
        d.status === 'approved' ? 'approved' : d.status === 'rejected' ? 'rejected' : 'pending',
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  };

  const unsubSent = onSnapshot(
    query(collection(db, 'claim_requests'), where('claimantId', '==', uid)),
    (snap) => {
      sent = snap.docs.map(mapDoc);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'claim_requests')
  );

  const unsubReceived = onSnapshot(
    query(collection(db, 'claim_requests'), where('ownerId', '==', uid)),
    (snap) => {
      received = snap.docs.map(mapDoc);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'claim_requests')
  );

  return () => {
    unsubSent();
    unsubReceived();
  };
}

export function subscribeUserNotifications(
  uid: string,
  onData: (notifications: NotificationRecord[]) => void
): () => void {
  const q = query(collection(db, 'notifications'), where('recipientId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: NotificationRecord[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            recipientId: d.recipientId,
            actorId: d.actorId,
            type: d.type,
            title: d.title,
            message: d.message,
            read: Boolean(d.read),
            relatedItemId: d.relatedItemId,
            createdAt: tsToIso(d.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
  );
}

export async function uploadNoteWithPdf(
  params: {
    title: string;
    description: string;
    branch: string;
    semester: Semester;
    subject: string;
    tags: string[];
    file: File;
    authorId: string;
    authorName: string;
    authorScholarNumber: string;
  },
  onProgress?: (percent: number) => void
): Promise<string> {
  const noteId = generateId('note');
  const path = `notes/${noteId}`;
  try {
    onProgress?.(20);
    const base64Data = await fileToBase64(params.file);
    onProgress?.(60);

    if (base64Data.length > 900_000) {
      throw new Error('Encoded PDF exceeds the 650 KB limit. Please compress your PDF.');
    }

    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'notes', noteId), {
      title: params.title.trim().slice(0, 120),
      description: params.description.trim().slice(0, 1000),
      branch: params.branch.trim().slice(0, 60),
      semester: params.semester,
      subject: params.subject.trim().slice(0, 100),
      tags: params.tags.slice(0, 8),
      fileName: params.file.name.slice(0, 160),
      fileSize: Math.round(params.file.size),
      fileStorage: 'firestore',
      fileUrl: '',
      authorId: params.authorId,
      authorName: params.authorName.trim().slice(0, 80),
      authorScholarNumber: params.authorScholarNumber.trim().toUpperCase().slice(0, 30),
      downloadCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'note_files', noteId), {
      noteId,
      authorId: params.authorId,
      mimeType: 'application/pdf',
      base64Data,
      createdAt: now,
    });

    onProgress?.(85);
    await batch.commit();
    onProgress?.(100);
    return noteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function downloadNotePdf(note: NoteRecord): Promise<void> {
  if (note.isDemo) {
    // Generate a crisp valid PDF Blob client-side for clearly labeled demonstration preview
    const sampleText = `CAMPUS CONNECT - IIIT BHOPAL (DEMONSTRATION SAMPLE)\n\nTitle: ${note.title}\nSubject: ${note.subject}\nSemester: ${note.semester}\nUploaded by: ${note.authorName} (${note.authorScholarNumber})\n\nThis is a clearly labeled demonstration study sheet. Sign in with your @iiitbhopal.ac.in account to upload and download real peer PDFs.`;
    const blob = new Blob([sampleText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = note.fileName.replace(/\.pdf$/i, '-demo-preview.txt');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  const filePath = `note_files/${note.id}`;
  try {
    const snap = await getDoc(doc(db, 'note_files', note.id));
    if (!snap.exists()) {
      throw new Error('PDF file payload was not found.');
    }
    const base64 = String(snap.data().base64Data || '');
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = note.fileName || `${note.title}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (auth.currentUser) {
      await updateDoc(doc(db, 'notes', note.id), {
        downloadCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, filePath);
  }
}

export async function deleteNote(noteId: string): Promise<void> {
  const path = `notes/${noteId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'notes', noteId));
    batch.delete(doc(db, 'note_files', noteId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleNoteBookmark(params: {
  userId: string;
  note: NoteRecord;
  isCurrentlyBookmarked: boolean;
}): Promise<boolean> {
  const bookmarkId = `${params.userId}_${params.note.id}`;
  const path = `bookmarks/${bookmarkId}`;
  try {
    if (params.isCurrentlyBookmarked) {
      await deleteDoc(doc(db, 'bookmarks', bookmarkId));
      return false;
    }
    await setDoc(doc(db, 'bookmarks', bookmarkId), {
      userId: params.userId,
      noteId: params.note.id,
      noteTitle: params.note.title.slice(0, 120),
      subject: params.note.subject.slice(0, 100),
      semester: params.note.semester,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCampusItem(params: {
  kind: 'lost' | 'found';
  itemName: string;
  category: ItemCategory;
  description: string;
  location: string;
  incidentDate: string;
  imageUrl: string;
  extraInfo: string;
  reporterId: string;
  reporterName: string;
}): Promise<string> {
  const colName = params.kind === 'lost' ? 'lost_items' : 'found_items';
  const itemId = generateId(params.kind);
  const path = `${colName}/${itemId}`;
  try {
    const now = serverTimestamp();
    const basePayload = {
      itemName: params.itemName.trim().slice(0, 120),
      category: params.category,
      description: params.description.trim().slice(0, 1200),
      location: params.location.trim().slice(0, 120),
      incidentDate: params.incidentDate,
      imageUrl: params.imageUrl.slice(0, 450000),
      status: 'open',
      reporterId: params.reporterId,
      reporterName: params.reporterName.trim().slice(0, 80),
      createdAt: now,
      updatedAt: now,
    };

    if (params.kind === 'lost') {
      await setDoc(doc(db, colName, itemId), {
        ...basePayload,
        claimInfo: params.extraInfo.trim().slice(0, 300),
      });
    } else {
      await setDoc(doc(db, colName, itemId), {
        ...basePayload,
        additionalInfo: params.extraInfo.trim().slice(0, 300),
      });
    }
    return itemId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markCampusItemResolved(item: CampusItemRecord): Promise<void> {
  const colName = item.kind === 'lost' ? 'lost_items' : 'found_items';
  const nextStatus = item.kind === 'lost' ? 'recovered' : 'returned';
  const path = `${colName}/${item.id}`;
  try {
    await updateDoc(doc(db, colName, item.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampusItem(item: CampusItemRecord): Promise<void> {
  const colName = item.kind === 'lost' ? 'lost_items' : 'found_items';
  const path = `${colName}/${item.id}`;
  try {
    await deleteDoc(doc(db, colName, item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitClaimRequest(params: {
  item: CampusItemRecord;
  claimantId: string;
  claimantName: string;
  claimantScholarNumber: string;
  proofMessage: string;
  handoffLocation: string;
}): Promise<string> {
  const claimId = generateId('claim');
  const notifId = generateId('notif');
  const path = `claim_requests/${claimId}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'claim_requests', claimId), {
      itemId: params.item.id,
      itemType: params.item.kind,
      itemName: params.item.itemName.slice(0, 120),
      ownerId: params.item.reporterId,
      claimantId: params.claimantId,
      claimantName: params.claimantName.trim().slice(0, 80),
      claimantScholarNumber: params.claimantScholarNumber.trim().toUpperCase().slice(0, 30),
      proofMessage: params.proofMessage.trim().slice(0, 800),
      handoffLocation: params.handoffLocation.trim().slice(0, 120),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'notifications', notifId), {
      recipientId: params.item.reporterId,
      actorId: params.claimantId,
      type: 'claim_received',
      title: `New claim request for ${params.item.itemName.slice(0, 60)}`,
      message: `${params.claimantName} (${params.claimantScholarNumber}) submitted an in-app verification request.`,
      read: false,
      relatedItemId: params.item.id,
      createdAt: now,
    });

    await batch.commit();
    return claimId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondToClaimRequest(params: {
  claim: ClaimRequestRecord;
  decision: 'approved' | 'rejected';
  actorId: string;
}): Promise<void> {
  const path = `claim_requests/${params.claim.id}`;
  const notifId = generateId('notif');
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(doc(db, 'claim_requests', params.claim.id), {
      status: params.decision,
      updatedAt: now,
    });

    batch.set(doc(db, 'notifications', notifId), {
      recipientId: params.claim.claimantId,
      actorId: params.actorId,
      type: params.decision === 'approved' ? 'claim_approved' : 'claim_rejected',
      title:
        params.decision === 'approved'
          ? `Claim approved: ${params.claim.itemName.slice(0, 60)}`
          : `Claim declined: ${params.claim.itemName.slice(0, 60)}`,
      message:
        params.decision === 'approved'
          ? `Meet at ${params.claim.handoffLocation} with your IIIT Bhopal ID card to complete handoff.`
          : 'The item reporter could not verify ownership from the submitted details.',
      read: false,
      relatedItemId: params.claim.itemId,
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
