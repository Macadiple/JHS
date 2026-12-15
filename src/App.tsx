import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CATALOG_BY_ID,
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
  generateInquiryRef,
  getCategoryCounts,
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
    const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is QuoteEntry =>
        entry &&
        typeof entry.itemId === 'string' &&
        (Boolean(CATALOG_BY_ID[entry.itemId]) || /^item-\d+$/i.test(entry.itemId)) &&
        typeof entry.qty === 'number' &&
        entry.qty > 0 &&
        typeof entry.unit === 'string',
    );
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
  const [projectRef, setProjectRef] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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
      setDebouncedSearchQuery(searchInput);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const applyImmediateSearch = useCallback((query: string) => {
    setSearchInput(query);
    setDebouncedSearchQuery(query);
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

    const nameLower = item.name.toLowerCase();
    const variantParts = [resolvedMaterial, resolvedColour]
      .filter((part): part is string => Boolean(part && !nameLower.includes(part.toLowerCase())))
      .join(' / ');
    const variantTag = variantParts ? ` (${variantParts})` : '';
    const specTag = sizeSpec?.trim() ? ` [${sizeSpec.trim()}]` : '';
    if (isOutOfStock) {
      showToast(
        language === 'bn'
          ? `${item.name}${variantTag}${specTag} (${qty} ${unit}) — স্টকের অনুরোধ যুক্ত হয়েছে`
          : `Added ${item.name}${variantTag}${specTag} (${qty} ${unit}) — Stock Request (Currently Out of Stock)`,
      );
      setQuoteDrawerOpen(true);
      return;
    }
    showToast(
      language === 'bn'
        ? `${item.name}${variantTag}${specTag} (${qty} ${unit}) কোটেশন লিস্টে যুক্ত হয়েছে`
        : `Added ${item.name}${variantTag}${specTag} (${qty} ${unit}) to Quote List`,
    );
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
    showToast(
      language === 'bn'
        ? `${label} কোটেশন লিস্টে যুক্ত হয়েছে`
        : `Added ${label} to Quote List`,
    );
    setQuoteDrawerOpen(true);
  };

  const handleUpdateQuoteQty = (index: number, delta: number) => {
    setQuoteEntries((prev) =>
      prev
        .map((entry, idx) =>
          idx === index ? { ...entry, qty: entry.qty + delta } : entry,
        )
        .filter((entry) => entry.qty > 0),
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
    <div className="min-h-screen bg-[#F7F4EC] text-[#161917] flex flex-col">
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

      {/* 6. Responsive Floating WhatsApp (Compact badge on mobile, pill on desktop, hidden on Trade section) */}
      <FloatingActions t={t} />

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
        catalogById={catalogById}
        isOpen={quoteDrawerOpen}
        onClose={() => setQuoteDrawerOpen(false)}
        entries={quoteEntries}
        referenceNumber={referenceNumber}
        customerName={customerName}
        onCustomerNameChange={setCustomerName}
        projectRef={projectRef}
        onProjectRefChange={setProjectRef}
        notes={quoteNotes}
        onNotesChange={setQuoteNotes}
        onUpdateQty={handleUpdateQuoteQty}
        onUpdateUnit={handleUpdateQuoteUnit}
        onUpdateSizeSpec={handleUpdateQuoteSizeSpec}
        onRemoveItem={handleRemoveQuoteItem}
        onClearAll={handleClearQuote}
        onOpenInquirySheet={() => {
          setQuoteDrawerOpen(false);
          setInquirySheetOpen(true);
        }}
        onCopyText={copyToClipboard}
        onNotify={showToast}
      />

      <InquirySheetModal
        t={t}
        catalogById={catalogById}
        isOpen={inquirySheetOpen}
        onClose={() => setInquirySheetOpen(false)}
        entries={quoteEntries}
        referenceNumber={referenceNumber}
        customerName={customerName}
        projectRef={projectRef}
        notes={quoteNotes}
      />

      {/* Toast Notifications (clears mobile sticky bar cleanly, bottom-left on desktop) */}
      <div
        aria-live="polite"
        className="no-print fixed bottom-20 md:bottom-6 left-4 right-4 sm:right-auto sm:left-5 z-[60] pointer-events-none flex flex-col gap-2 sm:max-w-sm"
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
