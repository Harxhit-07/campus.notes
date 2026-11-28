import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  containsPiiWarning,
  filterAndSortNotes,
  filterCampusItems,
  parseTagsInput,
  validateInstituteRegistration,
  validatePdfFile,
} from './campusLogic';
import { CampusItemRecord, NoteRecord } from '../types/campus';

test('validateInstituteRegistration accepts valid IIIT Bhopal credentials with matching prefix', () => {
  const result = validateInstituteRegistration({
    fullName: 'Harshit Kumawat',
    scholarNumber: '26U010139',
    instituteEmail: '26u010139@iiitbhopal.ac.in',
    password: 'StrongPassword123',
    confirmPassword: 'StrongPassword123',
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('validateInstituteRegistration rejects non-institute emails and mismatched scholar prefixes', () => {
  const nonInstitute = validateInstituteRegistration({
    fullName: 'Harshit Kumawat',
    scholarNumber: '26U010139',
    instituteEmail: 'harshit@gmail.com',
    password: 'StrongPassword123',
    confirmPassword: 'StrongPassword123',
  });
  assert.equal(nonInstitute.valid, false);
  assert.ok(nonInstitute.errors.instituteEmail);

  const mismatch = validateInstituteRegistration({
    fullName: 'Harshit Kumawat',
    scholarNumber: '26U010139',
    instituteEmail: '26u010999@iiitbhopal.ac.in',
    password: 'StrongPassword123',
    confirmPassword: 'StrongPassword123',
  });
  assert.equal(mismatch.valid, false);
  assert.match(mismatch.errors.instituteEmail, /match scholar number/i);
});

test('filterAndSortNotes filters by semester, search query, and sorts trending accurately', () => {
  const sampleNotes: NoteRecord[] = [
    {
      id: '1',
      title: 'FoCP Pointers Lab',
      description: 'C memory allocation',
      branch: 'Computer Science & Engineering (CSE)',
      semester: 'First Semester',
      subject: 'FoCP (CSE-1003)',
      tags: ['C', 'Pointers'],
      fileName: 'focp.pdf',
      fileSize: 12000,
      fileStorage: 'firestore',
      fileUrl: '',
      authorId: 'u1',
      authorName: 'Harshit',
      authorScholarNumber: '26U010139',
      downloadCount: 5,
      createdAt: '2026-11-20T10:00:00.000Z',
      updatedAt: '2026-11-20T10:00:00.000Z',
    },
    {
      id: '2',
      title: 'Graphs & Shortest Paths',
      description: 'Dijkstra notes',
      branch: 'Computer Science & Engineering (CSE)',
      semester: 'Third Semester',
      subject: 'DSA',
      tags: ['Graphs'],
      fileName: 'dsa.pdf',
      fileSize: 22000,
      fileStorage: 'firestore',
      fileUrl: '',
      authorId: 'u2',
      authorName: 'Aarav',
      authorScholarNumber: '24U010012',
      downloadCount: 42,
      createdAt: '2026-11-18T10:00:00.000Z',
      updatedAt: '2026-11-18T10:00:00.000Z',
    },
  ];

  const trending = filterAndSortNotes(sampleNotes, {
    search: '',
    semester: 'All',
    branch: 'All',
    subject: '',
    sortBy: 'trending',
  });
  assert.equal(trending[0].id, '2');

  const sem1 = filterAndSortNotes(sampleNotes, {
    search: 'pointers',
    semester: 'First Semester',
    branch: 'All',
    subject: '',
    sortBy: 'newest',
  });
  assert.equal(sem1.length, 1);
  assert.equal(sem1[0].id, '1');
});

test('filterCampusItems isolates lost/found kinds and category filters', () => {
  const items: CampusItemRecord[] = [
    {
      id: 'l1',
      kind: 'lost',
      itemName: 'Sony Headphones',
      category: 'Electronics',
      description: 'Black over-ear',
      location: 'Block C',
      incidentDate: '2026-11-25',
      imageUrl: '',
      extraInfo: '',
      status: 'open',
      reporterId: 'u1',
      reporterName: 'Ananya',
      createdAt: '2026-11-25T10:00:00.000Z',
      updatedAt: '2026-11-25T10:00:00.000Z',
    },
    {
      id: 'f1',
      kind: 'found',
      itemName: 'Hostel Keys',
      category: 'Keys',
      description: 'Three brass keys',
      location: 'Library',
      incidentDate: '2026-11-26',
      imageUrl: '',
      extraInfo: '',
      status: 'returned',
      reporterId: 'u2',
      reporterName: 'Rohan',
      createdAt: '2026-11-26T10:00:00.000Z',
      updatedAt: '2026-11-26T10:00:00.000Z',
    },
  ];

  const openLostElectronics = filterCampusItems(items, {
    kind: 'lost',
    category: 'Electronics',
    location: 'All',
    search: 'sony',
    status: 'open',
  });
  assert.equal(openLostElectronics.length, 1);
  assert.equal(openLostElectronics[0].id, 'l1');
});

test('validatePdfFile and containsPiiWarning enforce upload and privacy boundaries', () => {
  assert.equal(
    validatePdfFile({ name: 'notes.pdf', type: 'application/pdf', size: 120_000 }),
    null
  );
  assert.ok(validatePdfFile({ name: 'photo.png', type: 'image/png', size: 50_000 }));
  assert.ok(validatePdfFile({ name: 'huge.pdf', type: 'application/pdf', size: 2_000_000 }));

  assert.equal(containsPiiWarning('Email me at 26u010139@iiitbhopal.ac.in'), true);
  assert.equal(containsPiiWarning('Call 9876543210'), true);
  assert.equal(containsPiiWarning('Deposited at Central Library desk.'), false);
  assert.deepEqual(parseTagsInput('C, Pointers, c, Lab, Exam'), ['C', 'Pointers', 'Lab', 'Exam']);
});

test('computeDashboardMetrics excludes demo data and aggregates real student counts accurately', () => {
  const metrics = computeDashboardMetrics({
    userId: 'u1',
    notes: [
      {
        id: 'real-1',
        title: 'Real Note',
        description: '',
        branch: 'CSE',
        semester: 'First Semester',
        subject: 'FoCP',
        tags: [],
        fileName: 'a.pdf',
        fileSize: 1000,
        fileStorage: 'firestore',
        fileUrl: '',
        authorId: 'u1',
        authorName: 'Harshit',
        authorScholarNumber: '26U010139',
        downloadCount: 7,
        createdAt: '2026-11-27T00:00:00.000Z',
        updatedAt: '2026-11-27T00:00:00.000Z',
      },
      {
        id: 'demo-1',
        title: 'Demo Note',
        description: '',
        branch: 'CSE',
        semester: 'First Semester',
        subject: 'FoCP',
        tags: [],
        fileName: 'd.pdf',
        fileSize: 1000,
        fileStorage: 'firestore',
        fileUrl: '',
        authorId: 'u1',
        authorName: 'Harshit',
        authorScholarNumber: '26U010139',
        downloadCount: 99,
        createdAt: '2026-11-27T00:00:00.000Z',
        updatedAt: '2026-11-27T00:00:00.000Z',
        isDemo: true,
      },
    ],
    lostItems: [],
    foundItems: [],
    bookmarks: [],
    claims: [],
  });
  assert.equal(metrics.notesUploaded, 1);
  assert.equal(metrics.totalDownloadsReceived, 7);
});
