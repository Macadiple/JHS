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
  MAX_ITEM_NOTE_LENGTH,
  generateInquiryRef,
  getCategoryCounts,
  normalizeSearchQuery,
  parseSavedQuoteEntries,
  trackAnalyticsEvent,
  upsertQuoteEntry,
  type QuoteEntry,
  type StockAvailabilityFilter,
} from './utils/catalogLogic';
import { filterGroupedProducts, groupCatalogProducts } from './utils/productGrouping';
import { fetchLiveCatalog, type CatalogSyncStatus } from './utils/sheetSync';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SearchFilterBar } from './components/SearchFilterBar';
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
  const [activeModalState, setActiveModalState] = useState<{
    group: GroupedCatalogProduct;
    initialVariantId?: string;
  } | null>(null);
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [inquirySheetOpen, setInquirySheetOpen] = useState(false);
  const [quoteEntries, setQuoteEntries] = useState<QuoteEntry[]>(() => loadSavedQuote());
  const [referenceNumber, setReferenceNumber] = useState<string>(() => generateInquiryRef());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [projectRef, setProjectRef] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastTrackedEmptySearchRef = useRef<string>('');

  const t = TRANSLATIONS[language];

  const catalogById = useMemo(
    () => Object.fromEntries(catalogItems.map((item) => [item.id, item])),
    [catalogItems],
  );

  const groupedCatalog = useMemo(
    () => groupCatalogProducts(catalogItems),
    [catalogItems],
  );

  const categoriesWithCounts = useMemo(
    () => getCategoryCounts(catalogItems),
    [catalogItems],
  );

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

  const filteredGroups = useMemo(
    () =>
      filterGroupedProducts(groupedCatalog, {
        category: selectedCategory,
        brand: selectedBrand,
        searchQuery: debouncedSearchQuery,
        availability: availabilityFilter,
      }),
    [groupedCatalog, selectedCategory, selectedBrand, debouncedSearchQuery, availabilityFilter],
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

  const activeModalGroup = useMemo(() => {
    if (!activeModalState) return null;
    return (
      groupedCatalog.find((g) => g.groupId === activeModalState.group.groupId) ??
      activeModalState.group
    );
  }, [activeModalState, groupedCatalog]);

  const handleOpenGroupDetails = useCallback(
    (group: GroupedCatalogProduct, initialVariantId?: string) => {
      setActiveModalState({ group, initialVariantId });
    },
    [],
  );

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
        setSyncStatus(fresh.source);
        if (fresh.source === 'live' && fresh.syncedAt) {
          setLastSyncedAt(fresh.syncedAt);
        }
      },
    }).then((result) => {
      if (!active) return;
      setCatalogItems(result.items);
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
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage issues
    }
    document.documentElement.lang = language;
  }, [language]);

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
        showToast('Unable to copy automatically. Please copy manually.');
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
    [showToast],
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
  ) => {
    const isOutOfStock = Boolean(
      variant?.isOutOfStock ?? (item.isOutOfStock || item.stockStatus === 'Out of Stock'),
    );
    const resolvedMaterial = variant?.material ?? item.material;
    const resolvedColour = variant?.colour ?? item.colour;
    const resolvedSlNo = variant?.slNo ?? item.itemCode;

    setQuoteEntries((prev) =>
      upsertQuoteEntry(prev, item.id, qty, unit, sizeSpec, isOutOfStock, {
        material: resolvedMaterial,
        colour: resolvedColour,
        slNo: resolvedSlNo,
      }),
    );

    trackAnalyticsEvent('add_to_quote');

    if (isOutOfStock) {
      showToast(
        language === 'bn'
          ? `${t.catalog.addedToast} — ${t.catalog.stockRequestTag}`
          : `${t.catalog.addedToast} — ${t.catalog.stockRequestTag}`,
      );
      setQuoteDrawerOpen(true);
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

  const handleUpdateQuoteItemNote = (index: number, itemNote: string) => {
    const clamped = itemNote.slice(0, MAX_ITEM_NOTE_LENGTH);
    setQuoteEntries((prev) =>
      prev.map((entry, idx) =>
        idx === index ? { ...entry, itemNote: clamped || undefined } : entry,
      ),
    );
  };

  const handleRemoveQuoteItem = (index: number) => {
    setQuoteEntries((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClearQuote = () => {
    setQuoteEntries([]);
    setReferenceNumber(generateInquiryRef());
    showToast(language === 'bn' ? 'কোটেশন লিস্ট খালি করা হয়েছে' : 'Quote List cleared');
  };

  const handleClearFilters = () => {
    applyImmediateSearch('');
    setSelectedCategory('All');
    setSelectedBrand('All Brands');
    setAvailabilityFilter('all');
  };

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectBrandFromMarquee = (brand: BrandFilter) => {
    if (brand !== 'All Brands') {
      applyImmediateSearch('');
      setSelectedCategory('All');
      setAvailabilityFilter('all');
    }
    setSelectedBrand(brand);
    scrollToCatalog();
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

      <main className="flex-1 no-print">
        {/* 1. Deep Forest Green Hero with FIND HARDWARE Search Bar completely inside */}
        <Hero t={t}>
          <SearchFilterBar
            t={t}
            searchQuery={searchInput}
            onSearchChange={setSearchInput}
            onImmediateSearch={applyImmediateSearch}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            categories={categoriesWithCounts}
            onShowResults={scrollToCatalog}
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
          allItems={catalogItems}
          categories={categoriesWithCounts}
          filteredGroups={filteredGroups}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          selectedBrand={selectedBrand}
          onSelectBrand={setSelectedBrand}
          availabilityFilter={availabilityFilter}
          onSelectAvailability={setAvailabilityFilter}
          searchQuery={debouncedSearchQuery}
          onClearFilters={handleClearFilters}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          onRefreshCatalog={() => syncLiveCatalog(true)}
          onOpenDetails={handleOpenGroupDetails}
          onAddToQuote={handleAddToQuote}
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
        initialVariantId={activeModalState?.initialVariantId}
        onClose={() => setActiveModalState(null)}
        onAddToQuote={handleAddToQuote}
      />

      <QuoteDrawer
        t={t}
        language={language}
        catalogById={catalogById}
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
        onUpdateQty={handleUpdateQuoteQty}
        onSetQty={handleSetQuoteQty}
        onUpdateUnit={handleUpdateQuoteUnit}
        onUpdateSizeSpec={handleUpdateQuoteSizeSpec}
        onUpdateItemNote={handleUpdateQuoteItemNote}
        onRemoveItem={handleRemoveQuoteItem}
        onClearAll={handleClearQuote}
        onCopyText={copyToClipboard}
        onOpenInquirySheet={() => {
          setQuoteDrawerOpen(false);
          setInquirySheetOpen(true);
        }}
        onNotify={showToast}
      />

      <InquirySheetModal
        t={t}
        language={language}
        catalogById={catalogById}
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
