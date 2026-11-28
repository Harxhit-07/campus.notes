import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  MapPin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CAMPUS_IMAGES,
  CAMPUS_LOCATIONS,
  CATEGORY_IMAGE_MAP,
  DEMO_ITEMS,
} from '../data/assets';
import {
  CampusItemRecord,
  ITEM_CATEGORIES,
  ItemCategory,
  PageRoute,
  StudentRecord,
} from '../types/campus';
import {
  containsPiiWarning,
  filterCampusItems,
  formatDisplayDate,
  validateImageFile,
} from '../utils/campusLogic';
import {
  compressImageToDataUrl,
  createCampusItem,
  deleteCampusItem,
  markCampusItemResolved,
  submitClaimRequest,
} from '../lib/campusService';
import { CampusImage } from '../components/InteractivePrimitives';

interface LostFoundPageProps {
  lostItems: CampusItemRecord[];
  foundItems: CampusItemRecord[];
  currentUserUid: string | null;
  student: StudentRecord | null;
  onNavigate: (page: PageRoute) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export const LostFoundPage: React.FC<LostFoundPageProps> = ({
  lostItems,
  foundItems,
  currentUserUid,
  student,
  onNavigate,
  onToast,
}) => {
  const [activeKind, setActiveKind] = useState<'all' | 'lost' | 'found'>('all');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'All'>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [search, setSearch] = useState('');
  const [showDemoSamples, setShowDemoSamples] = useState(true);

  // Report modal state
  const [reportModalKind, setReportModalKind] = useState<'lost' | 'found' | null>(null);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [extraInfo, setExtraInfo] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [reportErrors, setReportErrors] = useState<Record<string, string>>({});
  const [submittingReport, setSubmittingReport] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Item details + Claim modal state
  const [selectedItem, setSelectedItem] = useState<CampusItemRecord | null>(null);
  const [claimProof, setClaimProof] = useState('');
  const [claimLocation, setClaimLocation] = useState<string>(CAMPUS_LOCATIONS[1]);
  const [claimError, setClaimError] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const allLiveItems = useMemo(() => [...lostItems, ...foundItems], [lostItems, foundItems]);

  const combinedItems = useMemo(() => {
    if (allLiveItems.length > 0) {
      return showDemoSamples ? [...allLiveItems, ...DEMO_ITEMS] : allLiveItems;
    }
    return showDemoSamples ? DEMO_ITEMS : [];
  }, [allLiveItems, showDemoSamples]);

  const filteredItems = useMemo(
    () =>
      filterCampusItems(combinedItems, {
        kind: activeKind,
        category: selectedCategory,
        location: locationFilter,
        search,
        status: statusFilter,
      }),
    [combinedItems, activeKind, selectedCategory, locationFilter, search, statusFilter]
  );

  const piiDetected = containsPiiWarning(`${description} ${extraInfo}`);

  const handlePhotoUpload = async (file: File | null) => {
    if (!file) return;
    const err = validateImageFile({ name: file.name, type: file.type, size: file.size });
    if (err) {
      setReportErrors((prev) => ({ ...prev, photo: err }));
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoPreview(compressed);
      setReportErrors((prev) => {
        const next = { ...prev };
        delete next.photo;
        return next;
      });
    } catch {
      setReportErrors((prev) => ({ ...prev, photo: 'Could not process the selected image.' }));
    }
  };

  const resetReportForm = () => {
    setItemName('');
    setCategory('Electronics');
    setDescription('');
    setLocation(CAMPUS_LOCATIONS[0]);
    setIncidentDate(new Date().toISOString().slice(0, 10));
    setExtraInfo('');
    setPhotoPreview('');
    setReportErrors({});
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModalKind) return;
    const errs: Record<string, string> = {};
    if (itemName.trim().length < 2) errs.itemName = 'Enter a clear item name (at least 2 characters).';
    if (description.trim().length < 5) errs.description = 'Describe identifying features (at least 5 characters).';
    if (location.trim().length < 2) errs.location = 'Specify the campus location.';
    if (!incidentDate) errs.incidentDate = 'Select an approximate date.';
    if (piiDetected) {
      errs.description =
        'Remove email addresses or phone numbers from public fields. Students verify via private in-app claims.';
    }

    setReportErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (!currentUserUid || !student) {
      onToast(
        'info',
        'Sign in required to post a report',
        'Authenticate with your verified IIIT Bhopal account to report lost or found belongings.'
      );
      setReportModalKind(null);
      onNavigate('auth');
      return;
    }

    setSubmittingReport(true);
    try {
      await createCampusItem({
        kind: reportModalKind,
        itemName,
        category,
        description,
        location,
        incidentDate,
        imageUrl: photoPreview || CATEGORY_IMAGE_MAP[category],
        extraInfo,
        reporterId: currentUserUid,
        reporterName: student.fullName,
      });
      onToast(
        'success',
        reportModalKind === 'lost' ? 'Lost item reported' : 'Found item published',
        `"${itemName.trim()}" is now live on the IIIT Bhopal Lost & Found board.`
      );
      resetReportForm();
      setReportModalKind(null);
    } catch (error) {
      onToast(
        'error',
        'Could not publish listing',
        error instanceof Error ? error.message : 'Please verify your account and try again.'
      );
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (selectedItem.isDemo) {
      onToast(
        'info',
        'Demonstration sample item',
        'Sign in and submit claim requests on real student listings to trigger live notifications.'
      );
      return;
    }
    if (!currentUserUid || !student) {
      onToast('info', 'Sign in required', 'Sign in with your verified account to submit a claim request.');
      setSelectedItem(null);
      onNavigate('auth');
      return;
    }
    if (selectedItem.reporterId === currentUserUid) {
      setClaimError('You cannot submit a claim request on your own listing.');
      return;
    }
    if (claimProof.trim().length < 10) {
      setClaimError('Provide at least 10 characters of identifying proof so the reporter can verify ownership.');
      return;
    }

    setClaimError('');
    setSubmittingClaim(true);
    try {
      await submitClaimRequest({
        item: selectedItem,
        claimantId: currentUserUid,
        claimantName: student.fullName,
        claimantScholarNumber: student.scholarNumber,
        proofMessage: claimProof,
        handoffLocation: claimLocation,
      });
      onToast(
        'success',
        'In-app claim request sent',
        'The reporter has been notified inside Campus Connect without exposing personal emails.'
      );
      setClaimProof('');
      setSelectedItem(null);
    } catch (error) {
      setClaimError(
        error instanceof Error ? error.message : 'Could not send claim request right now.'
      );
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleResolveItem = async (item: CampusItemRecord) => {
    try {
      await markCampusItemResolved(item);
      onToast(
        'success',
        item.kind === 'lost' ? 'Marked as Recovered' : 'Marked as Returned',
        `"${item.itemName}" status has been updated.`
      );
      setSelectedItem(null);
    } catch {
      onToast('error', 'Status update failed', 'Please try again.');
    }
  };

  const handleDeleteItem = async (item: CampusItemRecord) => {
    try {
      await deleteCampusItem(item);
      onToast('success', 'Listing deleted', `"${item.itemName}" has been removed.`);
      setSelectedItem(null);
    } catch {
      onToast('error', 'Delete failed', 'Please try again.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Visual Marketplace Header */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-[#10172A]">
        <CampusImage
          src={CAMPUS_IMAGES.lostFoundFlatlay}
          alt="Student essentials arranged on architectural desk"
          fallbackTitle="Campus Lost and Found"
          className="h-60 sm:h-64 w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#10172A]/95 via-[#10172A]/82 to-[#10172A]/35"
        />
        <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#50D9D0] uppercase">
            Module Two · Campus Lost &amp; Found
          </p>
          <div className="mt-2 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Campus Recovery Hub
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-200 sm:text-base">
                Browse missing and found items across IIIT Bhopal. Every claim is verified inside
                the portal — student email addresses are never publicly exposed.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetReportForm();
                  setReportModalKind('lost');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-rose-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/20 transition-transform hover:scale-[1.02] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Report Lost Item</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  resetReportForm();
                  setReportModalKind('found');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#3985FF] to-[#50D9D0] px-4 py-3 text-sm font-semibold text-[#10172A] shadow-lg shadow-[#50D9D0]/20 transition-transform hover:scale-[1.02] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Report Found Item</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Two Visually Distinct Section Switchers (Lost vs Found) */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setActiveKind('all')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            activeKind === 'all'
              ? 'border-[#3985FF] bg-[#3985FF]/10 dark:bg-[#3985FF]/15 shadow-md'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <p className="text-xs font-semibold tracking-wider text-[#3985FF] uppercase">All Listings</p>
          <p className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white">
            Complete Campus Feed
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveKind('lost')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            activeKind === 'lost'
              ? 'border-rose-500 bg-rose-500/10 dark:bg-rose-500/15 shadow-md'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] hover:border-rose-400/60'
          }`}
        >
          <p className="text-xs font-semibold tracking-wider text-rose-500 uppercase">Lost Items</p>
          <p className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white">
            Missing Belongings
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveKind('found')}
          className={`rounded-2xl border p-4 text-left transition-all ${
            activeKind === 'found'
              ? 'border-[#50D9D0] bg-[#50D9D0]/12 dark:bg-[#50D9D0]/15 shadow-md'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] hover:border-[#50D9D0]/60'
          }`}
        >
          <p className="text-xs font-semibold tracking-wider text-[#0E9488] dark:text-[#50D9D0] uppercase">
            Found Items
          </p>
          <p className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white">
            Ready to Reclaim
          </p>
        </button>
      </div>

      {/* Image-Based Category Showcase Cards */}
      <section aria-label="Browse by category" className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Browse by Category
          </h2>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="text-xs font-semibold text-[#7047EB] dark:text-[#C8B6FF] hover:underline"
            >
              Show All Categories
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {ITEM_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(active ? 'All' : cat)}
                className={`group relative overflow-hidden rounded-2xl border text-left transition-all ${
                  active
                    ? 'border-[#7047EB] ring-2 ring-[#7047EB]/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-[#3985FF]/60'
                }`}
              >
                <CampusImage
                  src={CATEGORY_IMAGE_MAP[cat]}
                  alt={`${cat} category`}
                  fallbackTitle={cat}
                  className="aspect-[4/3] w-full"
                  imgClassName="group-hover:scale-110"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172A]/90 via-[#10172A]/35 to-transparent"
                />
                <span className="absolute inset-x-2 bottom-2 truncate text-xs font-semibold text-white">
                  {cat}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search, Location, Status Filter Bar */}
      <div className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search lost and found items"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items, brands, colors, or descriptions..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8F9FC] dark:bg-[#10172A] py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#3985FF] focus:outline-none"
          />
        </div>

        <div className="md:col-span-4">
          <select
            aria-label="Filter by campus location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#3985FF] focus:outline-none"
          >
            <option value="All">All Campus Locations</option>
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by resolution status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'open' | 'resolved')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#3985FF] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open / Active</option>
            <option value="resolved">Recovered / Returned</option>
          </select>
        </div>
      </div>

      {/* Demo toggle & count */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Showing <strong className="font-mono-tabular text-slate-950 dark:text-white">{filteredItems.length}</strong>{' '}
          {filteredItems.length === 1 ? 'listing' : 'listings'}
        </p>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={showDemoSamples}
            onChange={(e) => setShowDemoSamples(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#3985FF]"
          />
          <span>Include clearly labeled demonstration samples</span>
        </label>
      </div>

      {/* Visual Marketplace Listings Grid */}
      {filteredItems.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#151F38]/50 px-6 py-16 text-center">
          <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            No items match your filters
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-300">
            Adjust your category or location filter, or report a missing or found belonging.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveKind('all');
              setSelectedCategory('All');
              setLocationFilter('All');
              setStatusFilter('all');
              setSearch('');
            }}
            className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => {
            const isLost = item.kind === 'lost';
            const isResolved = item.status !== 'open';
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.24) }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
              >
                {/* Large Item Photograph */}
                <div className="relative overflow-hidden">
                  <CampusImage
                    src={item.imageUrl || CATEGORY_IMAGE_MAP[item.category]}
                    alt={item.itemName}
                    fallbackTitle={item.itemName}
                    className="aspect-[4/3] w-full"
                    imgClassName="group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172A]/85 via-transparent to-[#10172A]/35"
                  />

                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase shadow-sm ${
                        isResolved
                          ? 'bg-emerald-600 text-white'
                          : isLost
                            ? 'bg-gradient-to-r from-[#7047EB] to-rose-500 text-white'
                            : 'bg-gradient-to-r from-[#3985FF] to-[#50D9D0] text-[#10172A]'
                      }`}
                    >
                      {isResolved ? item.status : isLost ? 'LOST' : 'FOUND'}
                    </span>

                    {item.isDemo && (
                      <span className="rounded-lg bg-[#10172A]/75 px-2.5 py-1 text-[11px] font-medium text-[#C8B6FF] backdrop-blur-sm">
                        Demo Sample
                      </span>
                    )}
                  </div>

                  <p className="absolute bottom-3 left-4 right-4 text-xs font-medium text-slate-200 truncate">
                    {item.category} · {formatDisplayDate(item.incidentDate)}
                  </p>
                </div>

                {/* Card Details */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="font-display text-lg font-bold leading-snug text-slate-950 dark:text-white line-clamp-2">
                      {item.itemName}
                    </h3>
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#3985FF]" />
                      <span className="truncate">{item.location}</span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setClaimProof('');
                        setClaimError('');
                      }}
                      className={`w-full rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                        isLost
                          ? 'bg-[#7047EB]/12 text-[#7047EB] hover:bg-[#7047EB] hover:text-white dark:bg-[#7047EB]/20 dark:text-[#C8B6FF] dark:hover:bg-[#7047EB] dark:hover:text-white'
                          : 'bg-[#3985FF]/12 text-[#2563EB] hover:bg-[#3985FF] hover:text-white dark:bg-[#50D9D0]/15 dark:text-[#50D9D0] dark:hover:bg-[#50D9D0] dark:hover:text-[#10172A]'
                      }`}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* REPORT LOST / FOUND MODAL */}
      <AnimatePresence>
        {reportModalKind && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#10172A]/75 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-item-heading"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="my-8 w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151F38] p-6 sm:p-8 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p
                    className={`text-xs font-semibold tracking-wider uppercase ${
                      reportModalKind === 'lost' ? 'text-rose-500' : 'text-[#0E9488] dark:text-[#50D9D0]'
                    }`}
                  >
                    {reportModalKind === 'lost' ? 'Report Missing Belonging' : 'Report Found Belonging'}
                  </p>
                  <h2
                    id="report-item-heading"
                    className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white"
                  >
                    {reportModalKind === 'lost' ? 'Submit Lost Item Report' : 'Submit Found Item Report'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReportModalKind(null)}
                  aria-label="Close report dialog"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleReportSubmit} noValidate className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="item-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Item Name *
                    </label>
                    <input
                      id="item-name"
                      type="text"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="e.g., Navy Sony Headphones"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                    />
                    {reportErrors.itemName && (
                      <p role="alert" className="mt-1 text-xs text-rose-500">{reportErrors.itemName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="item-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Category *
                    </label>
                    <select
                      id="item-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ItemCategory)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                    >
                      {ITEM_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="item-location" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {reportModalKind === 'lost' ? 'Last Seen Location *' : 'Found Location *'}
                    </label>
                    <select
                      id="item-location"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                    >
                      {CAMPUS_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="item-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {reportModalKind === 'lost' ? 'Approximate Date *' : 'Found Date *'}
                    </label>
                    <input
                      id="item-date"
                      type="date"
                      value={incidentDate}
                      onChange={(e) => setIncidentDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="item-description" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Description *
                  </label>
                  <textarea
                    id="item-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe appearance, stickers, case color, or where it was placed..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                  />
                  {reportErrors.description && (
                    <p role="alert" className="mt-1 text-xs text-rose-500">{reportErrors.description}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="item-extra" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {reportModalKind === 'lost'
                      ? 'Verification / Claim Instructions (no personal email or phone)'
                      : 'Handoff / Additional Information (no personal email or phone)'}
                  </label>
                  <input
                    id="item-extra"
                    type="text"
                    value={extraInfo}
                    onChange={(e) => setExtraInfo(e.target.value)}
                    placeholder="e.g., Deposited at Central Library desk — verify via in-app claim."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                  />
                </div>

                {piiDetected && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      Privacy safeguard: Please remove email addresses or phone numbers. Campus
                      Connect coordinates returns through private in-app claim requests.
                    </p>
                  </div>
                )}

                {/* Photo upload */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Item Photograph (optional — defaults to category photo)
                  </label>
                  <div className="mt-1.5 flex items-center gap-4">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#7047EB]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{photoPreview ? 'Replace Photo' : 'Upload Photo'}</span>
                    </button>
                    {photoPreview && (
                      <img
                        src={photoPreview}
                        alt="Uploaded item preview"
                        className="h-12 w-16 rounded-lg object-cover border border-slate-300 dark:border-slate-700"
                      />
                    )}
                  </div>
                  {reportErrors.photo && (
                    <p role="alert" className="mt-1 text-xs text-rose-500">{reportErrors.photo}</p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setReportModalKind(null)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-2.5 text-sm font-semibold text-white shadow-md disabled:opacity-60"
                  >
                    {submittingReport ? 'Submitting...' : 'Publish Listing'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ITEM DETAILS & AUTHENTICATED CLAIM MODAL */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#10172A]/80 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="item-detail-heading"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="my-8 grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151F38] shadow-2xl lg:grid-cols-12"
            >
              {/* Left large photo */}
              <div className="relative lg:col-span-6 bg-slate-950">
                <CampusImage
                  src={selectedItem.imageUrl || CATEGORY_IMAGE_MAP[selectedItem.category]}
                  alt={selectedItem.itemName}
                  fallbackTitle={selectedItem.itemName}
                  className="h-72 lg:h-full w-full"
                />
                <div className="absolute top-4 left-4">
                  <span
                    className={`rounded-lg px-3 py-1 text-xs font-bold tracking-wider uppercase ${
                      selectedItem.status !== 'open'
                        ? 'bg-emerald-600 text-white'
                        : selectedItem.kind === 'lost'
                          ? 'bg-gradient-to-r from-[#7047EB] to-rose-500 text-white'
                          : 'bg-gradient-to-r from-[#3985FF] to-[#50D9D0] text-[#10172A]'
                    }`}
                  >
                    {selectedItem.status !== 'open'
                      ? selectedItem.status
                      : selectedItem.kind === 'lost'
                        ? 'LOST ITEM'
                        : 'FOUND ITEM'}
                  </span>
                </div>
              </div>

              {/* Right details & claim flow */}
              <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#7047EB] dark:text-[#C8B6FF]">
                        {selectedItem.category}
                        {selectedItem.isDemo ? ' · Demonstration Sample' : ''}
                      </p>
                      <h2
                        id="item-detail-heading"
                        className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white"
                      >
                        {selectedItem.itemName}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      aria-label="Close item details"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#3985FF]" />
                      <span>{selectedItem.location}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[#7047EB] dark:text-[#C8B6FF]" />
                      <span>Reported on {formatDisplayDate(selectedItem.incidentDate)} by {selectedItem.reporterName}</span>
                    </p>
                    <p className="flex items-center gap-2 text-[#0E9488] dark:text-[#50D9D0]">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Private in-app claim flow — personal emails stay hidden</span>
                    </p>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {selectedItem.description}
                  </p>

                  {selectedItem.extraInfo && (
                    <p className="mt-3 rounded-xl bg-slate-100 dark:bg-[#10172A] p-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {selectedItem.extraInfo}
                    </p>
                  )}

                  {/* Owner Controls OR Authenticated In-App Claim Request */}
                  {currentUserUid &&
                  !selectedItem.isDemo &&
                  selectedItem.reporterId === currentUserUid ? (
                    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 dark:border-slate-800 pt-5">
                      {selectedItem.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => handleResolveItem(selectedItem)}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {selectedItem.kind === 'lost' ? 'Mark Recovered' : 'Mark Returned'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(selectedItem)}
                        className="inline-flex items-center gap-2 rounded-xl border border-rose-300 dark:border-rose-800 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Delete Listing</span>
                      </button>
                    </div>
                  ) : selectedItem.status === 'open' ? (
                    <form
                      onSubmit={handleClaimSubmit}
                      className="mt-6 space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5"
                    >
                      <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                        Submit Authenticated Claim Request
                      </h3>
                      <div>
                        <label
                          htmlFor="claim-proof"
                          className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                        >
                          Ownership Proof / Identifying Detail *
                        </label>
                        <textarea
                          id="claim-proof"
                          rows={2}
                          value={claimProof}
                          onChange={(e) => setClaimProof(e.target.value)}
                          placeholder="Mention unique marks, contents, or serial suffix to verify..."
                          className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="claim-handoff"
                          className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                        >
                          Preferred Campus Handoff Spot
                        </label>
                        <select
                          id="claim-handoff"
                          value={claimLocation}
                          onChange={(e) => setClaimLocation(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                        >
                          {CAMPUS_LOCATIONS.map((loc) => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </select>
                      </div>
                      {claimError && (
                        <p role="alert" className="text-xs font-medium text-rose-500">
                          {claimError}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={submittingClaim}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-4 py-2.5 text-xs font-semibold text-white shadow-md disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{submittingClaim ? 'Sending Claim...' : 'Send Claim Request'}</span>
                      </button>
                    </form>
                  ) : (
                    <div className="mt-6 rounded-xl bg-emerald-500/10 p-4 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      This item has already been marked as {selectedItem.status}.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
