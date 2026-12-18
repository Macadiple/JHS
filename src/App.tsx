import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CATALOG_ITEMS,
  type BrandFilter,
  type CatalogItem,
  type CategoryName,
  type GroupedCatalogProduct,
  type ProductVariant,
  type UnitOption,
} from './data/catalog';
import { TRANSLATIONS, type Language } from './data/translations';
import {
  BUYER_DETAILS_STORAGE_KEY,
  adjustQuoteEntryQtyOrRemove,
  applyVariantToQuoteEntry,
  buildDuplicateVariantQuoteEntry,
  clearSavedBuyerDetails,
  generateInquiryRef,
  hasAnyBuyerDetails,
  loadSavedBuyerDetails,
  normalizeSearchQuery,
  parseSavedQuoteEntries,
  saveBuyerDetails,
  trackAnalyticsEvent,
  upsertQuoteEntry,
  type QuoteEntry,
  type StockAvailabilityFilter,
} from './utils/catalogLogic';
import {
  filterGroupedProducts,
  filterVisibleCatalogGroups,
  getGroupedCategoryCounts,
  groupCatalogProducts,
  scopeGroupToBrand,
} from './utils/productGrouping';
import {
  SAVED_QUOTES_STORAGE_KEY,
  addOrUpdateSavedQuote,
  buildSavedQuoteItems,
  formatSentSavedQuoteLabel,
  loadSavedQuotesFromStorage,
  mergeReconciledQuoteEntries,
  persistSavedQuotesToStorage,
  reconcileSavedQuoteItems,
  type SavedQuote,
} from './utils/savedQuotes';
import {
  fetchLiveCatalog,
  filterStorefrontItemsWithImages,
  getAllowedUnitsForProduct,
  type CatalogSyncStatus,
} from './utils/sheetSync';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CompactStickySearchBar, SearchFilterBar } from './components/SearchFilterBar';
import { BrandLogoMarquee } from './components/BrandLogoMarquee';
import { CatalogSection } from './components/CatalogSection';
import { ClientPlaques } from './components/ClientPlaques';
import { TradeSection } from './components/TradeSection';
import { Footer } from './components/Footer';
import { FloatingActions } from './components/FloatingActions';
import { ProductModal } from './components/ProductModal';
import { QuoteDrawer } from './components/QuoteDrawer';
import { InquirySheetModal } from './components/InquirySheetModal';

const QUOTE_STORAGE_KEY = 'janata_hardware_quote_list_v2';
const LANG_STORAGE_KEY = 'janata_hardware_lang_v1';

interface ToastMessage {
  id: number;
  text: string;
}

function loadSavedQuote(): QuoteEntry[] {
  try {
    return parseSavedQuoteEntries(localStorage.getItem(QUOTE_STORAGE_KEY));
  } catch {
    return [];
  }
}

function loadSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'bn' ? 'bn' : 'en';
  } catch {
    return 'en';
  }
}

export default function App() {
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(CATALOG_ITEMS);
  const [syncStatus, setSyncStatus] = useState<CatalogSyncStatus>('syncing');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [language, setLanguage] = useState<Language>(() => loadSavedLanguage());
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryName | 'All'>('All');
  const [selectedBrand, setSelectedBrand] = useState<BrandFilter>('All Brands');
  const [availabilityFilter, setAvailabilityFilter] = useState<StockAvailabilityFilter>('all');
  const [popularOnly, setPopularOnly] = useState(false);
  const [activeModalState, setActiveModalState] = useState<{
    group: GroupedCatalogProduct;
    initialVariantId?: string;
  } | null>(null);
  const [selectedVariantByGroup, setSelectedVariantByGroup] = useState<
    Record<string, string | null>
  >({});
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [inquirySheetOpen, setInquirySheetOpen] = useState(false);
  const [quoteEntries, setQuoteEntries] = useState<QuoteEntry[]>(() => loadSavedQuote());
  const [savedQuotes, setSavedQuotes] = useState<SavedQuote[]>(() => loadSavedQuotesFromStorage());
  const [referenceNumber, setReferenceNumber] = useState<string>(() => generateInquiryRef());
  const [initialBuyerDetails] = useState(() => loadSavedBuyerDetails());
  const [customerName, setCustomerName] = useState(initialBuyerDetails.customerName);
  const [customerPhone, setCustomerPhone] = useState(initialBuyerDetails.customerPhone);
  const [projectRef, setProjectRef] = useState(initialBuyerDetails.projectRef);
  const [quoteNotes, setQuoteNotes] = useState(initialBuyerDetails.notes);
  const [brokenImageUrls, setBrokenImageUrls] = useState<Set<string>>(() => new Set());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isStickySearchVisible, setIsStickySearchVisible] = useState(false);
  const heroSearchRef = useRef<HTMLDivElement | null>(null);
  const lastTrackedEmptySearchRef = useRef<string>('');

  const t = TRANSLATIONS[language];

  const handleImageError = useCallback((failedUrl: string) => {
    setBrokenImageUrls((prev) => {
      if (prev.has(failedUrl)) return prev;
      const next = new Set(prev);
      next.add(failedUrl);
      return next;
    });
  }, []);

  const catalogById = useMemo(
    () => Object.fromEntries(catalogItems.map((item) => [item.id, item])),
    [catalogItems],
  );

  const allCatalogGroups = useMemo(
    () => groupCatalogProducts(catalogItems),
    [catalogItems],
  );

  const groupedCatalog = useMemo(
    () =>
      filterVisibleCatalogGroups(
        groupCatalogProducts(filterStorefrontItemsWithImages(catalogItems)),
        brokenImageUrls,
      ),
    [catalogItems, brokenImageUrls],
  );

  const visibleCatalogItems = useMemo(() => {
    const visibleItemIds = new Set(
      groupedCatalog.flatMap((group) => group.variants.map((v) => v.itemId)),
    );
    return catalogItems.filter((item) => visibleItemIds.has(item.id));
  }, [catalogItems, groupedCatalog]);

  const categoriesWithCounts = useMemo(
    () => getGroupedCategoryCounts(groupedCatalog).filter((cat) => cat.count > 0),
    [groupedCatalog],
  );

  useEffect(() => {
    if (
      syncStatus !== 'syncing' &&
      selectedCategory !== 'All' &&
      categoriesWithCounts.length > 0 &&
      !categoriesWithCounts.some((cat) => cat.name === selectedCategory)
    ) {
      setSelectedCategory('All');
    }
  }, [syncStatus, selectedCategory, categoriesWithCounts]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(normalizeSearchQuery(searchInput));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const applyImmediateSearch = useCallback((query: string) => {
    setSearchInput(query);
    setDebouncedSearchQuery(normalizeSearchQuery(query));
  }, []);

  const hasAnyPopularBadge = useMemo(
    () => groupedCatalog.some((g) => g.hasPopularBadge || g.badge === 'popular'),
    [groupedCatalog],
  );

  useEffect(() => {
    if (!hasAnyPopularBadge && popularOnly) {
      setPopularOnly(false);
    }
  }, [hasAnyPopularBadge, popularOnly]);

  const filteredGroups = useMemo(
    () =>
      filterGroupedProducts(groupedCatalog, {
        category: selectedCategory,
        brand: selectedBrand,
        searchQuery: debouncedSearchQuery,
        availability: availabilityFilter,
        popularOnly: popularOnly && hasAnyPopularBadge,
      }),
    [
      groupedCatalog,
      selectedCategory,
      selectedBrand,
      debouncedSearchQuery,
      availabilityFilter,
      popularOnly,
      hasAnyPopularBadge,
    ],
  );

  useEffect(() => {
    if (syncStatus === 'syncing') return;
    if (!debouncedSearchQuery) {
      lastTrackedEmptySearchRef.current = '';
      return;
    }
    if (
      filteredGroups.length === 0 &&
      lastTrackedEmptySearchRef.current !== debouncedSearchQuery
    ) {
      lastTrackedEmptySearchRef.current = debouncedSearchQuery;
      trackAnalyticsEvent('search_no_results');
    }
  }, [syncStatus, debouncedSearchQuery, filteredGroups.length]);

  useEffect(() => {
    setSelectedVariantByGroup({});
  }, [selectedBrand]);

  const activeModalGroup = useMemo(() => {
    if (!activeModalState) return null;
    const baseGroup = groupedCatalog.find(
      (g) => g.groupId === activeModalState.group.groupId,
    );
    return baseGroup ? scopeGroupToBrand(baseGroup, selectedBrand) : null;
  }, [activeModalState, groupedCatalog, selectedBrand]);

  const handleOpenGroupDetails = useCallback(
    (group: GroupedCatalogProduct, initialVariantId?: string) => {
      setActiveModalState({ group, initialVariantId });
    },
    [],
  );

  const handleSelectVariant = useCallback((groupId: string, variantId: string | null) => {
    setSelectedVariantByGroup((prev) => ({ ...prev, [groupId]: variantId }));
  }, []);

  const showToast = useCallback((text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 2800);
  }, []);

  const syncLiveCatalog = useCallback(
    async (notifyOnComplete = false) => {
      setSyncStatus('syncing');
      const result = await fetchLiveCatalog({ forceRefresh: true });
      setCatalogItems(result.items);
      setBrokenImageUrls(new Set());
      setSyncStatus(result.source);
      if (result.source === 'live' && result.syncedAt) {
        setLastSyncedAt(result.syncedAt);
      }
      if (notifyOnComplete) {
        showToast(
          result.source === 'live'
            ? language === 'bn'
              ? 'লাইভ স্টক ক্যাটালগ রিফ্রেশ হয়েছে'
              : 'Live stock catalogue refreshed'
            : language === 'bn'
              ? 'লাইভ শিট পাওয়া যায়নি — অফলাইন ক্যাটালগ দেখানো হচ্ছে'
              : 'Live sheet unreachable — showing offline catalogue',
        );
      }
    },
    [showToast, language],
  );

  useEffect(() => {
    let active = true;
    fetchLiveCatalog({
      onBackgroundUpdate: (fresh) => {
        if (!active) return;
        setCatalogItems(fresh.items);
        setBrokenImageUrls(new Set());
        setSyncStatus(fresh.source);
        if (fresh.source === 'live' && fresh.syncedAt) {
          setLastSyncedAt(fresh.syncedAt);
        }
      },
    }).then((result) => {
      if (!active) return;
      setCatalogItems(result.items);
      setBrokenImageUrls(new Set());
      setSyncStatus(result.source);
      if (result.source === 'live' && result.syncedAt) {
        setLastSyncedAt(result.syncedAt);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(quoteEntries));
    } catch {
      // Ignore storage quota issues
    }
  }, [quoteEntries]);

  useEffect(() => {
    persistSavedQuotesToStorage(savedQuotes);
  }, [savedQuotes]);

  useEffect(() => {
    saveBuyerDetails({
      customerName,
      customerPhone,
      projectRef,
      notes: quoteNotes,
    });
  }, [customerName, customerPhone, projectRef, quoteNotes]);

  // Cross-tab sync for Saved Quotes, live Quote List, and saved Buyer Details
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SAVED_QUOTES_STORAGE_KEY) {
        setSavedQuotes(loadSavedQuotesFromStorage());
      } else if (event.key === QUOTE_STORAGE_KEY) {
        setQuoteEntries(loadSavedQuote());
      } else if (event.key === BUYER_DETAILS_STORAGE_KEY) {
        const nextDetails = loadSavedBuyerDetails();
        setCustomerName(nextDetails.customerName);
        setCustomerPhone(nextDetails.customerPhone);
        setProjectRef(nextDetails.projectRef);
        setQuoteNotes(nextDetails.notes);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage issues
    }
    document.documentElement.lang = language;
  }, [language]);

  // Reveal compact sticky search bar once hero search card scrolls behind the 64px top navbar
  useEffect(() => {
    const target = heroSearchRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setIsStickySearchVisible(!entry.isIntersecting && entry.boundingClientRect.bottom <= 65);
      },
      {
        rootMargin: '-64px 0px 0px 0px',
        threshold: 0,
      },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  // Lock background page scroll while any modal or drawer is open
  const hasOpenOverlay = Boolean(activeModalGroup || quoteDrawerOpen || inquirySheetOpen);
  useEffect(() => {
    if (!hasOpenOverlay) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [hasOpenOverlay]);

  // Repair any stale localStorage quote units that are not allowed for the matched product
  useEffect(() => {
    setQuoteEntries((prev) => {
      let changed = false;
      const next = prev.map((entry) => {
        if (entry.unlisted) return entry;
        const item = catalogById[entry.itemId];
        if (!item) return entry;
        const allowed = getAllowedUnitsForProduct(item);
        if (allowed.includes(entry.unit)) return entry;
        changed = true;
        return { ...entry, unit: allowed[0] };
      });
      return changed ? next : prev;
    });
  }, [catalogById]);

  const copyToClipboard = useCallback(
    (text: string, successMessage: string) => {
      const fallbackCopy = () => {
        try {
          const el = document.createElement('textarea');
          el.value = text;
          el.setAttribute('readonly', '');
          el.style.position = 'fixed';
          el.style.opacity = '0';
          document.body.appendChild(el);
          el.focus();
          el.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(el);
          if (ok) {
            showToast(successMessage);
            return;
          }
        } catch {
          // fall through
        }
        showToast(
          language === 'bn'
            ? 'স্বয়ংক্রিয়ভাবে কপি করা যায়নি। অনুগ্রহ করে ম্যানুয়ালি কপি করুন।'
            : 'Unable to copy automatically. Please copy manually.',
        );
      };

      if (navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(() => showToast(successMessage))
          .catch(() => fallbackCopy());
      } else {
        fallbackCopy();
      }
    },
    [showToast, language],
  );

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    showToast(lang === 'bn' ? 'বাংলা ভাষায় পরিবর্তিত হয়েছে' : 'Switched interface to English');
  };

  const handleAddToQuote = (
    item: CatalogItem,
    qty: number,
    unit: UnitOption,
    sizeSpec?: string,
    variant?: ProductVariant,
    sizeThickness?: { selectedSize?: string; selectedThickness?: string },
  ) => {
    const isOutOfStock = Boolean(
      variant?.isOutOfStock ?? (item.isOutOfStock || item.stockStatus === 'Out of Stock'),
    );
    const resolvedMaterial = variant ? variant.material : item.material;
    const resolvedColour = variant ? variant.colour : item.colour;
    const resolvedSlNo = variant?.slNo ?? item.itemCode;
    const resolvedImageUrl =
      variant?.image ?? variant?.imageUrl ?? item.image ?? item.imageUrl;

    const rawBrand = (variant ? variant.brand : item.brand)?.trim() ?? '';
    const resolvedBrand = rawBrand && !rawBrand.includes(' · ') ? rawBrand : undefined;

    setQuoteEntries((prev) =>
      upsertQuoteEntry(prev, item.id, qty, unit, sizeSpec, isOutOfStock, {
        material: resolvedMaterial,
        colour: resolvedColour,
        selectedSize: sizeThickness?.selectedSize,
        selectedThickness: sizeThickness?.selectedThickness,
        slNo: resolvedSlNo,
        imageUrl: resolvedImageUrl,
        savedName: item.name,
        savedBrand: resolvedBrand,
      }),
    );

    trackAnalyticsEvent('add_to_quote');

    if (isOutOfStock) {
      showToast(`${t.catalog.addedToast} — ${t.catalog.stockRequestTag}`);
      return;
    }
    showToast(t.catalog.addedToast);
  };

  const handleAddMultipleToQuote = (
    items: Array<{ item: CatalogItem; qty: number; unit: UnitOption; sizeSpec?: string }>,
    label: string,
  ) => {
    setQuoteEntries((prev) =>
      items.reduce(
        (acc, entry) =>
          upsertQuoteEntry(
            acc,
            entry.item.id,
            entry.qty,
            entry.unit,
            entry.sizeSpec,
            Boolean(entry.item.isOutOfStock || entry.item.stockStatus === 'Out of Stock'),
            {
              material: entry.item.material,
              colour: entry.item.colour,
              slNo: entry.item.itemCode,
              imageUrl: entry.item.image ?? entry.item.imageUrl,
              savedName: entry.item.name,
              savedBrand: entry.item.brand,
            },
          ),
        prev,
      ),
    );
    trackAnalyticsEvent('add_to_quote');
    showToast(
      language === 'bn'
        ? `${label} কোটেশন লিস্টে যুক্ত হয়েছে`
        : `Added ${label} to Quote List`,
    );
    setQuoteDrawerOpen(true);
  };

  const handleUpdateQuoteQty = (index: number, delta: number) => {
    setQuoteEntries((prev) =>
      prev.map((entry, idx) =>
        idx === index ? { ...entry, qty: Math.max(1, entry.qty + delta) } : entry,
      ),
    );
  };

  const handleAdjustQuoteEntryOrRemove = (index: number, delta: number) => {
    setQuoteEntries((prev) => adjustQuoteEntryQtyOrRemove(prev, index, delta));
  };

  const handleSetQuoteQty = (index: number, nextQty: number) => {
    const safeQty = Math.max(1, Math.floor(nextQty));
    setQuoteEntries((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, qty: safeQty } : entry)),
    );
  };

  const handleUpdateQuoteUnit = (index: number, unit: UnitOption) => {
    setQuoteEntries((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, unit } : entry)),
    );
  };

  const handleUpdateQuoteSizeSpec = (index: number, sizeSpec: string) => {
    setQuoteEntries((prev) =>
      prev.map((entry, idx) =>
        idx === index ? { ...entry, sizeSpec: sizeSpec || undefined } : entry,
      ),
    );
  };

  const handleUpdateQuoteSize = (index: number, selectedSize: string) => {
    setQuoteEntries((prev) =>
      prev.map((entry, idx) => {
        if (idx !== index) return entry;
        const next: QuoteEntry = {
          ...entry,
          selectedSize: selectedSize.trim() || undefined,
        };
        if (!next.selectedSize) delete next.selectedSize;
        return next;
      }),
    );
  };

  const handleUpdateQuoteThickness = (index: number, selectedThickness: string) => {
    setQuoteEntries((prev) =>
      prev.map((entry, idx) => {
        if (idx !== index) return entry;
        const next: QuoteEntry = {
          ...entry,
          selectedThickness: selectedThickness.trim() || undefined,
        };
        if (!next.selectedThickness) delete next.selectedThickness;
        return next;
      }),
    );
  };

  const handleRemoveQuoteItem = (index: number) => {
    setQuoteEntries((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleDuplicateQuoteItem = (
    index: number,
  ): { insertedIndex: number; hasVariantSelect: boolean } => {
    const result = buildDuplicateVariantQuoteEntry(quoteEntries, index, allCatalogGroups);
    if (result.insertedIndex >= 0) {
      setQuoteEntries(result.entries);
    }
    return {
      insertedIndex: result.insertedIndex,
      hasVariantSelect: result.hasVariantSelect,
    };
  };

  const handleUpdateQuoteVariant = (
    index: number,
    group: GroupedCatalogProduct,
    variant: ProductVariant,
  ) => {
    setQuoteEntries((prev) => applyVariantToQuoteEntry(prev, index, group, variant));
  };

  const handleClearSavedBuyerDetails = () => {
    clearSavedBuyerDetails();
    setCustomerName('');
    setCustomerPhone('');
    setProjectRef('');
    setQuoteNotes('');
    showToast(t.drawer.savedInfoClearedToast);
  };

  const handleClearQuote = () => {
    setQuoteEntries([]);
    setReferenceNumber(generateInquiryRef());
    showToast(language === 'bn' ? 'কোটেশন লিস্ট খালি করা হয়েছে' : 'Quote List cleared');
  };

  const handleSaveCurrentQuote = (label: string) => {
    const items = buildSavedQuoteItems(quoteEntries, catalogById);
    if (items.length === 0) {
      showToast(t.drawer.emptyActionToast);
      return;
    }
    const result = addOrUpdateSavedQuote(savedQuotes, {
      label,
      sent: false,
      items,
      customerName,
      customerPhone,
      projectRef,
      notes: quoteNotes,
    });
    if (result.status === 'duplicate') {
      showToast(t.drawer.quoteDuplicateToast);
      return;
    }
    setSavedQuotes(result.quotes);
    showToast(
      result.evicted ? t.drawer.quoteLimitEvictedToast : t.drawer.quoteSavedToast,
    );
  };

  const handleAutoSaveSentQuote = () => {
    const items = buildSavedQuoteItems(quoteEntries, catalogById);
    if (items.length === 0) return;
    const result = addOrUpdateSavedQuote(savedQuotes, {
      label: formatSentSavedQuoteLabel(language),
      sent: true,
      items,
      customerName,
      customerPhone,
      projectRef,
      notes: quoteNotes,
    });
    if (result.status === 'duplicate') return;
    setSavedQuotes(result.quotes);
    if (result.evicted) {
      showToast(t.drawer.quoteLimitEvictedToast);
    }
  };

  const handleReorderSavedQuote = (quote: SavedQuote, mode: 'replace' | 'merge') => {
    const reconciled = reconcileSavedQuoteItems(quote.items, catalogItems);
    if (mode === 'replace') {
      setQuoteEntries(reconciled);
      setCustomerName(quote.customerName ?? '');
      setCustomerPhone(quote.customerPhone ?? '');
      setProjectRef(quote.projectRef ?? '');
      setQuoteNotes(quote.notes ?? '');
      setReferenceNumber(generateInquiryRef());
      showToast(t.drawer.quoteLoadedToast);
    } else {
      setQuoteEntries((prev) => mergeReconciledQuoteEntries(prev, reconciled));
      if (!customerName && quote.customerName) setCustomerName(quote.customerName);
      if (!customerPhone && quote.customerPhone) setCustomerPhone(quote.customerPhone);
      if (!projectRef && quote.projectRef) setProjectRef(quote.projectRef);
      if (!quoteNotes && quote.notes) setQuoteNotes(quote.notes);
      showToast(t.drawer.quoteMergedToast);
    }
  };

  const handleRenameSavedQuote = (id: string, nextLabel: string) => {
    const trimmed = nextLabel.trim().slice(0, 120);
    if (!trimmed) return;
    setSavedQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, label: trimmed } : q)),
    );
    showToast(t.drawer.quoteRenamedToast);
  };

  const handleDeleteSavedQuote = (id: string) => {
    setSavedQuotes((prev) => prev.filter((q) => q.id !== id));
    showToast(t.drawer.quoteDeletedToast);
  };

  const handleClearAllSavedQuotes = () => {
    setSavedQuotes([]);
    showToast(t.drawer.savedQuotesClearedToast);
  };

  const handleClearFilters = () => {
    applyImmediateSearch('');
    setSelectedCategory('All');
    setSelectedBrand('All Brands');
    setAvailabilityFilter('all');
    setPopularOnly(false);
  };

  const scrollToCatalog = useCallback((onlyIfOutsideCatalog = false) => {
    const catalogEl = document.getElementById('catalog');
    if (!catalogEl) return;

    const stickyOffset = 124;
    const rect = catalogEl.getBoundingClientRect();

    if (onlyIfOutsideCatalog) {
      const isAlreadyViewingCatalog =
        rect.top <= stickyOffset + 40 && rect.bottom >= stickyOffset + 120;
      if (isAlreadyViewingCatalog) {
        return;
      }
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const targetTop = Math.max(0, window.scrollY + rect.top - stickyOffset);
    window.scrollTo({
      top: targetTop,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, []);

  const handleSelectBrandFromMarquee = (brand: BrandFilter) => {
    if (brand !== 'All Brands') {
      applyImmediateSearch('');
      setSelectedCategory('All');
      setAvailabilityFilter('all');
      setPopularOnly(false);
    }
    setSelectedBrand(brand);
    scrollToCatalog();
  };

  const handleQuickSearchChip = (query: string) => {
    setSelectedCategory('All');
    setSelectedBrand('All Brands');
    setAvailabilityFilter('all');
    setPopularOnly(false);
    applyImmediateSearch(query);
  };

  const handleHeroSearchSubmit = (query: string) => {
    if (query.trim().length > 0 && selectedBrand !== 'All Brands') {
      setSelectedBrand('All Brands');
    }
    applyImmediateSearch(query);
  };

  return (
    <div
      className={`min-h-screen bg-[#F7F4EC] text-[#161917] flex flex-col print:min-h-0 print:bg-white print:pb-0 ${
        quoteEntries.length > 0 ? 'pb-16 md:pb-0' : ''
      }`}
    >
      <Navbar
        language={language}
        onLanguageChange={handleLanguageChange}
        t={t}
        quoteCount={quoteEntries.length}
        onOpenQuote={() => setQuoteDrawerOpen(true)}
      />

      <CompactStickySearchBar
        t={t}
        visible={isStickySearchVisible}
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        onImmediateSearch={applyImmediateSearch}
        onSubmitSearch={handleHeroSearchSubmit}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        categories={categoriesWithCounts}
        onShowResults={() => scrollToCatalog(true)}
      />

      <main className="flex-1 no-print">
        {/* 1. Deep Forest Green Hero with FIND HARDWARE Search Bar completely inside */}
        <Hero t={t}>
          <SearchFilterBar
            t={t}
            language={language}
            searchQuery={searchInput}
            onSearchChange={setSearchInput}
            onImmediateSearch={applyImmediateSearch}
            onQuickSearchChip={handleQuickSearchChip}
            onHeroSearchSubmit={handleHeroSearchSubmit}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            categories={categoriesWithCounts}
            onShowResults={() => scrollToCatalog(false)}
            wrapperRef={heroSearchRef}
          />
        </Hero>

        {/* Clickable Left-Sliding Featured Brands Logo Marquee */}
        <BrandLogoMarquee
          t={t}
          selectedBrand={selectedBrand}
          onSelectBrand={handleSelectBrandFromMarquee}
        />

        {/* 2. Warm Cream Stock Catalogue */}
        <CatalogSection
          t={t}
          language={language}
          allItems={visibleCatalogItems}
          categories={categoriesWithCounts}
          filteredGroups={filteredGroups}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          selectedBrand={selectedBrand}
          onSelectBrand={setSelectedBrand}
          availabilityFilter={availabilityFilter}
          onSelectAvailability={setAvailabilityFilter}
          popularOnly={popularOnly}
          onTogglePopularOnly={() => setPopularOnly((prev) => !prev)}
          hasAnyPopularBadge={hasAnyPopularBadge}
          searchQuery={debouncedSearchQuery}
          onClearFilters={handleClearFilters}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          onRefreshCatalog={() => syncLiveCatalog(true)}
          onOpenDetails={handleOpenGroupDetails}
          onAddToQuote={handleAddToQuote}
          quoteEntries={quoteEntries}
          onAdjustQuoteEntryQty={handleAdjustQuoteEntryOrRemove}
          selectedVariantByGroup={selectedVariantByGroup}
          onSelectVariant={handleSelectVariant}
          onImageError={handleImageError}
        />

        {/* 3. Warm Cream Organisations We Have Supplied (below Catalogue, above Trade) */}
        <ClientPlaques t={t} />

        {/* 4. Dark Obsidian Trade & Contractor Section (Bundles + Trade Enquiries) */}
        <TradeSection
          t={t}
          language={language}
          catalogItems={catalogItems}
          onAddMultipleToQuote={handleAddMultipleToQuote}
          onNotify={showToast}
        />
      </main>

      {/* 5. Deep Forest Green Visit Shop & Footer with Map */}
      <Footer t={t} language={language} />

      {/* 6. Floating Back-to-Top, WhatsApp, and Mobile Sticky Quote Bar */}
      <FloatingActions
        t={t}
        language={language}
        quoteCount={quoteEntries.length}
        onOpenQuote={() => setQuoteDrawerOpen(true)}
      />

      <ProductModal
        t={t}
        language={language}
        group={activeModalGroup}
        allGroups={groupedCatalog}
        selectedBrand={selectedBrand}
        initialVariantId={activeModalState?.initialVariantId}
        selectedVariantId={
          activeModalGroup ? selectedVariantByGroup[activeModalGroup.groupId] : undefined
        }
        onSelectVariant={handleSelectVariant}
        onClose={() => setActiveModalState(null)}
        onSelectRelated={handleOpenGroupDetails}
        onAddToQuote={handleAddToQuote}
        onImageError={handleImageError}
      />

      <QuoteDrawer
        t={t}
        language={language}
        catalogById={catalogById}
        allGroups={allCatalogGroups}
        isOpen={quoteDrawerOpen}
        onClose={() => setQuoteDrawerOpen(false)}
        entries={quoteEntries}
        referenceNumber={referenceNumber}
        customerName={customerName}
        onCustomerNameChange={setCustomerName}
        customerPhone={customerPhone}
        onCustomerPhoneChange={setCustomerPhone}
        projectRef={projectRef}
        onProjectRefChange={setProjectRef}
        notes={quoteNotes}
        onNotesChange={setQuoteNotes}
        hasSavedBuyerDetails={hasAnyBuyerDetails({
          customerName,
          customerPhone,
          projectRef,
          notes: quoteNotes,
        })}
        onClearSavedBuyerDetails={handleClearSavedBuyerDetails}
        onUpdateQty={handleUpdateQuoteQty}
        onSetQty={handleSetQuoteQty}
        onUpdateUnit={handleUpdateQuoteUnit}
        onUpdateSizeSpec={handleUpdateQuoteSizeSpec}
        onUpdateSize={handleUpdateQuoteSize}
        onUpdateThickness={handleUpdateQuoteThickness}
        onDuplicateItem={handleDuplicateQuoteItem}
        onUpdateVariant={handleUpdateQuoteVariant}
        onRemoveItem={handleRemoveQuoteItem}
        onClearAll={handleClearQuote}
        onCopyText={copyToClipboard}
        onOpenInquirySheet={() => {
          setQuoteDrawerOpen(false);
          setInquirySheetOpen(true);
        }}
        savedQuotes={savedQuotes}
        onSaveCurrentQuote={handleSaveCurrentQuote}
        onAutoSaveSentQuote={handleAutoSaveSentQuote}
        onReorderSavedQuote={handleReorderSavedQuote}
        onRenameSavedQuote={handleRenameSavedQuote}
        onDeleteSavedQuote={handleDeleteSavedQuote}
        onClearAllSavedQuotes={handleClearAllSavedQuotes}
        searchQuery={debouncedSearchQuery}
        onNotify={showToast}
      />

      <InquirySheetModal
        t={t}
        language={language}
        catalogById={catalogById}
        allGroups={allCatalogGroups}
        isOpen={inquirySheetOpen}
        onClose={() => setInquirySheetOpen(false)}
        entries={quoteEntries}
        referenceNumber={referenceNumber}
        customerName={customerName}
        customerPhone={customerPhone}
        projectRef={projectRef}
        notes={quoteNotes}
        onNotify={showToast}
      />

      {/* Toast Notifications (clears mobile sticky bar cleanly, bottom-left on desktop) */}
      <div
        aria-live="polite"
        data-testid="toast-container"
        className={`no-print fixed left-4 right-4 sm:right-auto sm:left-5 z-[60] pointer-events-none flex flex-col gap-2 sm:max-w-sm ${
          quoteEntries.length > 0 ? 'bottom-20 md:bottom-6' : 'bottom-5 md:bottom-6'
        }`}
      >
        {toasts.slice(-2).map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto bg-[#161917] text-[#F7F4EC] border border-white/18 px-4 py-3 rounded-lg shadow-xl text-xs font-medium"
          >
            {toast.text}
          </div>
        ))}
      </div>
    </div>
  );
}
