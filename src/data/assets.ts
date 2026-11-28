import { CampusItemRecord, ItemCategory, NoteRecord } from '../types/campus';

export const CAMPUS_IMAGES = {
  heroStudents: '/src/assets/images/hero_campus_students_1795863265156.jpg',
  notesLibrary: '/src/assets/images/notes_library_study_1795863267323.jpg',
  lostFoundFlatlay: '/src/assets/images/lost_found_belongings_1795863266511.jpg',
  aboutCampus: '/src/assets/images/about_campus_collab_1795863267665.jpg',
  itemElectronics: '/src/assets/images/item_headphones_electronics_1795863268045.jpg',
  itemBackpack: '/src/assets/images/item_backpack_essentials_1795863268331.jpg',
} as const;

export const CATEGORY_IMAGE_MAP: Record<ItemCategory, string> = {
  Electronics: CAMPUS_IMAGES.itemElectronics,
  'Books & Notebooks': CAMPUS_IMAGES.notesLibrary,
  'ID Cards': CAMPUS_IMAGES.lostFoundFlatlay,
  Wallets: CAMPUS_IMAGES.lostFoundFlatlay,
  Keys: CAMPUS_IMAGES.itemBackpack,
  Bags: CAMPUS_IMAGES.itemBackpack,
  Clothing: CAMPUS_IMAGES.aboutCampus,
  Other: CAMPUS_IMAGES.lostFoundFlatlay,
};

export const CAMPUS_LOCATIONS = [
  'New Teaching Block (NTB)',
  'Central Library & Reading Hall',
  'Computer Science Lab — Block C',
  'Lecture Hall Complex (LHC)',
  'Student Activity Center (SAC)',
  'Hostel Mess & Courtyard',
  'Main Auditorium Corridor',
  'Innovation & IoT Lab',
] as const;

/**
 * Clearly labeled demonstration catalog records.
 * These are NEVER counted in live Firestore database statistics; they are only
 * shown when the student opts to preview demonstration content or when the live
 * database has no submissions yet, and every card displays a clear "Demo Sample" label.
 */
export const DEMO_NOTES: NoteRecord[] = [
  {
    id: 'demo-note-focp',
    title: 'Fundamentals of Computer Programming (CSE-1003) Complete C & Algorithms Notes',
    description:
      'Structured unit-wise notes covering pointers, recursion, structures, file I/O, and memory layout with IIIT Bhopal lab problem walkthroughs.',
    branch: 'Computer Science & Engineering (CSE)',
    semester: 'First Semester',
    subject: 'FoCP (CSE-1003)',
    tags: ['C Programming', 'Pointers', 'Mid-Sem', 'Lab Guide'],
    fileName: 'CSE-1003-FoCP-Complete-Notes.pdf',
    fileSize: 2480120,
    fileStorage: 'firestore',
    fileUrl: '',
    authorId: 'demo-author-1',
    authorName: 'Harshit Kumawat',
    authorScholarNumber: '26U010139',
    downloadCount: 0,
    createdAt: '2026-11-18T10:30:00.000Z',
    updatedAt: '2026-11-18T10:30:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-note-dsa',
    title: 'Data Structures & Algorithms — Trees, Graphs & Dynamic Programming Sheet',
    description:
      'Annotated complexity proofs, AVL/Red-Black tree rotations, Dijkstra and Bellman-Ford traces, plus end-semester practice problems.',
    branch: 'Computer Science & Engineering (CSE)',
    semester: 'Third Semester',
    subject: 'Data Structures (CSE-2001)',
    tags: ['DSA', 'Graphs', 'DP', 'End-Sem'],
    fileName: 'CSE-2001-DSA-Graphs-DP.pdf',
    fileSize: 3912400,
    fileStorage: 'firestore',
    fileUrl: '',
    authorId: 'demo-author-2',
    authorName: 'Aarav Deshmukh',
    authorScholarNumber: '24U010042',
    downloadCount: 0,
    createdAt: '2026-11-21T14:15:00.000Z',
    updatedAt: '2026-11-21T14:15:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-note-os',
    title: 'Operating Systems — Process Scheduling, Deadlocks & Virtual Memory',
    description:
      'Concise exam revision handbook covering CPU scheduling algorithms, semaphores, Banker algorithm tables, and multi-level paging.',
    branch: 'Information Technology (IT)',
    semester: 'Fourth Semester',
    subject: 'Operating Systems (IT-2004)',
    tags: ['OS', 'Concurrency', 'Memory', 'Revision'],
    fileName: 'IT-2004-Operating-Systems-Handbook.pdf',
    fileSize: 1845600,
    fileStorage: 'firestore',
    fileUrl: '',
    authorId: 'demo-author-3',
    authorName: 'Meera Nair',
    authorScholarNumber: '24U020088',
    downloadCount: 0,
    createdAt: '2026-11-24T09:00:00.000Z',
    updatedAt: '2026-11-24T09:00:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-note-digital',
    title: 'Digital Logic Design — K-Maps, Sequential Circuits & FSM Synthesis',
    description:
      'Worked examples for Boolean minimization, Mealy/Moore state diagrams, flip-flop excitation tables, and Verilog timing basics.',
    branch: 'Electronics & Communication (ECE)',
    semester: 'Second Semester',
    subject: 'Digital Electronics (ECE-1004)',
    tags: ['Digital Logic', 'FSM', 'Verilog'],
    fileName: 'ECE-1004-Digital-Logic-FSM.pdf',
    fileSize: 2104800,
    fileStorage: 'firestore',
    fileUrl: '',
    authorId: 'demo-author-4',
    authorName: 'Rohan Kulkarni',
    authorScholarNumber: '25U030019',
    downloadCount: 0,
    createdAt: '2026-11-25T16:40:00.000Z',
    updatedAt: '2026-11-25T16:40:00.000Z',
    isDemo: true,
  },
];

export const DEMO_ITEMS: CampusItemRecord[] = [
  {
    id: 'demo-lost-headphones',
    kind: 'lost',
    itemName: 'Matte Navy Wireless Over-Ear Headphones & Silver Power Bank',
    category: 'Electronics',
    description:
      'Left on the second-row charging desk near the glass partition after the afternoon CSE lab session. Headphones have a tiny scratch near the USB-C port.',
    location: 'Computer Science Lab — Block C',
    incidentDate: '2026-11-25',
    imageUrl: CAMPUS_IMAGES.itemElectronics,
    extraInfo: 'Please submit an in-app claim request with the serial suffix or case sticker detail.',
    status: 'open',
    reporterId: 'demo-reporter-1',
    reporterName: 'Ananya Verma',
    createdAt: '2026-11-25T13:10:00.000Z',
    updatedAt: '2026-11-25T13:10:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-found-backpack',
    kind: 'found',
    itemName: 'Dark Slate Tech Backpack with Engineering Logbook & Key Fob',
    category: 'Bags',
    description:
      'Found unattended on the wooden reading bench by the east library window around 6:15 PM. Currently deposited safely at the Central Library reception desk.',
    location: 'Central Library & Reading Hall',
    incidentDate: '2026-11-26',
    imageUrl: CAMPUS_IMAGES.itemBackpack,
    extraInfo: 'Claimant should confirm the notebook cover project title and keychain tag inside.',
    status: 'open',
    reporterId: 'demo-reporter-2',
    reporterName: 'Siddharth Joshi',
    createdAt: '2026-11-26T18:20:00.000Z',
    updatedAt: '2026-11-26T18:20:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-found-id-bundle',
    kind: 'found',
    itemName: 'Campus ID Lanyard, Brass Key Ring & Insulated Silver Bottle',
    category: 'ID Cards',
    description:
      'Picked up from Lecture Hall 204 front row after the 11 AM FoCP lecture. Kept safely with the Academic Block duty attendant.',
    location: 'Lecture Hall Complex (LHC)',
    incidentDate: '2026-11-27',
    imageUrl: CAMPUS_IMAGES.lostFoundFlatlay,
    extraInfo: 'Verify your scholar number through an in-app claim request to arrange pickup.',
    status: 'open',
    reporterId: 'demo-reporter-3',
    reporterName: 'Priya Tiwari',
    createdAt: '2026-11-27T11:45:00.000Z',
    updatedAt: '2026-11-27T11:45:00.000Z',
    isDemo: true,
  },
];
