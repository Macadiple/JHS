import type { CategoryName, StockStatus } from './catalog';

export type Language = 'en' | 'bn';

export interface Translations {
  nav: {
    catalog: string;
    categories: string;
    trade: string;
    clients: string;
    visit: string;
    retail: string;
    tradeMode: string;
    quoteList: string;
    buyerMode: string;
    languageLabel: string;
  };
  hero: {
    locationLine: string;
    stockedBadge: string;
    headlineLine1: string;
    headlineLine2: string;
    retailSubheadline: string;
    tradeSubheadline: string;
    browseCatalogCta: string;
    bulkListCta: string;
    suppliedByLabel: string;
  };
  search: {
    title: string;
    searchLabel: string;
    searchPlaceholder: string;
    categoryLabel: string;
    allCategories: string;
    browseCta: string;
    viewResultsCta: string;
    quickSearchLabel: string;
  };
  clients: {
    eyebrow: string;
    heading: string;
    subtext: string;
    recordPrefix: string;
    uploadLogo: string;
    replaceLogo: string;
    resetAll: string;
  };
  categories: {
    eyebrow: string;
    heading: string;
    categoryOf: string;
    sampleItems: string;
    totalLabel: string;
    viewAllIn: string;
    itemSingular: string;
    itemPlural: string;
    names: Record<CategoryName, string>;
    shortLabels: Record<CategoryName, string>;
  };
  brands: {
    eyebrow: string;
    heading: string;
    allBrands: string;
    activeFilterPrefix: string;
    clearFilter: string;
  };
  catalog: {
    eyebrow: string;
    heading: string;
    showingPrefix: string;
    ofWord: string;
    matchingSuffix: string;
    totalInStockSuffix: string;
    tradeHint: string;
    retailHint: string;
    clearFilters: string;
    gridView: string;
    tableView: string;
    allTab: string;
    emptyTitle: string;
    emptySubtext: string;
    resetAllFilters: string;
    unitLabel: string;
    details: string;
    addToQuote: string;
    showFewer: string;
    viewFullCatalog: string;
    tableCode: string;
    tableProduct: string;
    tableCategory: string;
    tableStatus: string;
    tableUnit: string;
    tableActions: string;
    syncLive: string;
    syncOffline: string;
    syncing: string;
    refreshStock: string;
    inquireRestock: string;
    inquireRestockNote: string;
    requestStock: string;
    stockRequestTag: string;
    availabilityAll: string;
    availabilityInStock: string;
    availabilityOutOfStock: string;
    materialLabel: string;
    colourLabel: string;
    quoteForRate: string;
    rateOnQuote: string;
    estSubtotal: string;
    optionsSuffix: string;
    stockStatuses: Record<StockStatus, string>;
  };
  modal: {
    stockCatalogPrefix: string;
    category: string;
    brandType: string;
    standardUnit: string;
    pricingAvailability: string;
    pricingValue: string;
    application: string;
    sizeSpecLabel: string;
    sizeSpecOptional: string;
    otherCustomSpec: string;
    customSpecPlaceholder: string;
    quantity: string;
    unit: string;
    addToQuoteList: string;
    walkInPickupPrefix: string;
  };
  trade: {
    kitsEyebrow: string;
    kitsHeading: string;
    kitsSubtext: string;
    selectedSuffix: string;
    addBundleCta: string;
    parserEyebrow: string;
    parserHeading: string;
    parserSubtext: string;
    examplesHeading: string;
    pasteLabel: string;
    loadSample: string;
    matchButton: string;
    clearButton: string;
    matchedSummarySuffix: string;
    addSelectedPrefix: string;
    addSelectedSuffix: string;
    colPick: string;
    colInput: string;
    colMatched: string;
    colQty: string;
    colStatus: string;
    statusMatched: string;
    statusAskShop: string;
    noDirectMatch: string;
  };
  drawer: {
    title: string;
    tradeBadge: string;
    retailBadge: string;
    emptyTitle: string;
    emptySubtext: string;
    lineItemSingular: string;
    lineItemPlural: string;
    selectedWord: string;
    clearAll: string;
    sizeSpecLabel: string;
    standardAny: string;
    customOption: string;
    customSpecPlaceholder: string;
    companyPlaceholder: string;
    projectRefPlaceholder: string;
    notesPlaceholder: string;
    sendWhatsApp: string;
    copyMessage: string;
    emailQuote: string;
    printInquirySheet: string;
  };
  inquirySheet: {
    previewTitle: string;
    printOrPdfBtn: string;
    closeBtn: string;
    docTitle: string;
    refLabel: string;
    dateLabel: string;
    clientLabel: string;
    projectLabel: string;
    colSl: string;
    colProduct: string;
    colBrand: string;
    colSpec: string;
    colQty: string;
    colUnit: string;
    colUnitRate: string;
    colTotal: string;
    subtotalLabel: string;
    preparedByLabel: string;
    footerNote: string;
  };
  footer: {
    shopSummary: string;
    visitHeading: string;
    phoneLabel: string;
    hoursLabel: string;
    linksHeading: string;
    linkCatalog: string;
    linkCategories: string;
    linkTrade: string;
    linkClients: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    nav: {
      catalog: 'Catalogue',
      categories: 'Categories',
      trade: 'Bulk & Trade',
      clients: 'Clients',
      visit: 'Visit Shop',
      retail: 'Retail',
      tradeMode: 'Trade',
      quoteList: 'Quote List',
      buyerMode: 'Buyer Mode',
      languageLabel: 'Language',
    },
    hero: {
      locationLine: 'Shop # 71, KBBS Super Market · Karwan Bazar, Dhaka',
      stockedBadge: 'Large Stock Catalogue',
      headlineLine1: 'RIGHT HARDWARE.',
      headlineLine2: 'FIRST TIME.',
      retailSubheadline:
        'Janata Hardware Store is a hardware shop at Shop # 71, KBBS Super Market, Karwan Bazar, Dhaka. Browse our vast stock catalogue—locks, door fittings, adhesives, cutting discs, nails, screws, and tools—build your quote list, and send your order enquiry directly via WhatsApp or email.',
      tradeSubheadline:
        'Janata Hardware Store is a hardware shop at Shop # 71, KBBS Super Market, Karwan Bazar, Dhaka. Explore our large stock catalogue across locks, fittings, adhesives, cutting discs, fasteners, and site tools, then assemble a trade quote list or paste your project bill of materials to request rates directly via WhatsApp, email, or a printable enquiry sheet.',
      browseCatalogCta: 'Browse Stock Catalogue',
      bulkListCta: 'Bulk Material List',
      suppliedByLabel: 'Supplied Hardware & Materials for Projects By',
    },
    search: {
      title: 'FIND HARDWARE',
      searchLabel: 'Search Stock Catalogue (EN / Bangla / Banglish)',
      searchPlaceholder: 'Try Albion, 4", tala, kobja, perek, atha, তালা...',
      categoryLabel: 'Category Filter',
      allCategories: 'All Categories',
      browseCta: 'Browse Catalogue',
      viewResultsCta: 'View Results',
      quickSearchLabel: 'Quick Search:',
    },
    clients: {
      eyebrow: 'Verified Supply Record',
      heading: 'Organisations We Have Supplied',
      subtext:
        'Past institutional and real-estate buyers supplied with locks, architectural fittings, adhesives, and site hardware from our Karwan Bazar shop.',
      recordPrefix: 'Record',
      uploadLogo: 'Upload Logo',
      replaceLogo: 'Replace',
      resetAll: 'Reset All Logos',
    },
    categories: {
      eyebrow: 'Vast Stock · Hardware Departments',
      heading: 'Browse by Category',
      categoryOf: 'Department',
      sampleItems: 'Featured Stocked Items',
      totalLabel: 'Total',
      viewAllIn: 'View All',
      itemSingular: 'item',
      itemPlural: 'items',
      names: {
        'Locks, Latches & Security Hardware': 'Locks, Latches & Security Hardware',
        'Door, Window & Furniture Fittings': 'Door, Window & Furniture Fittings',
        'Adhesives, Sealants, Waterproofing & Finishes':
          'Adhesives, Sealants, Waterproofing & Finishes',
        'Cutting, Grinding & Abrasives': 'Cutting, Grinding & Abrasives',
        'Nails, Screws & Wire': 'Nails, Screws & Wire',
        'Hand Tools, Welding, Ladders & Plumbing/Misc':
          'Hand Tools, Welding, Ladders & Plumbing/Misc',
      },
      shortLabels: {
        'Locks, Latches & Security Hardware': 'Locks & Security',
        'Door, Window & Furniture Fittings': 'Door & Furniture Fittings',
        'Adhesives, Sealants, Waterproofing & Finishes': 'Adhesives & Waterproofing',
        'Cutting, Grinding & Abrasives': 'Cutting & Abrasives',
        'Nails, Screws & Wire': 'Nails, Screws & Wire',
        'Hand Tools, Welding, Ladders & Plumbing/Misc': 'Hand Tools & Ladders',
      },
    },
    brands: {
      eyebrow: 'Verified Stock Directory',
      heading: 'Brands We Stock',
      allBrands: 'All Brands',
      activeFilterPrefix: 'Filtering by brand:',
      clearFilter: 'Clear Filter',
    },
    catalog: {
      eyebrow: 'Complete Shop Inventory',
      heading: 'Stock Catalogue',
      showingPrefix: 'Showing',
      ofWord: 'of',
      matchingSuffix: 'matching items',
      totalInStockSuffix: 'total in catalogue',
      tradeHint: 'Trade mode: select Box, Kg, Tin, or Size/Spec for bulk quotes',
      retailHint: 'Add items to your Quote List to request rates via WhatsApp or email',
      clearFilters: 'Clear Filters',
      gridView: 'Grid View',
      tableView: 'Table View',
      allTab: 'All',
      emptyTitle: 'No matching stock items found',
      emptySubtext: 'Try a shorter keyword, Banglish term (like tala or kobja), or clear filters.',
      resetAllFilters: 'Reset All Filters',
      unitLabel: 'Unit',
      details: 'Details',
      addToQuote: 'Add to Quote',
      showFewer: 'Show Fewer Items',
      viewFullCatalog: 'View Full Catalogue',
      tableCode: 'Code',
      tableProduct: 'Product Name',
      tableCategory: 'Category',
      tableStatus: 'Status',
      tableUnit: 'Unit',
      tableActions: 'Actions',
      syncLive: 'Live Stock Synced',
      syncOffline: 'Showing Offline Catalogue',
      syncing: 'Syncing Live Stock...',
      refreshStock: 'Refresh live stock',
      inquireRestock: 'Enquire for Restock',
      inquireRestockNote:
        'Currently out of stock (0 available) — click Request Stock to add this item to your Quote List for restock confirmation.',
      requestStock: 'Request Stock',
      stockRequestTag: 'Stock Request (Currently 0 / Out of Stock)',
      availabilityAll: 'All Items',
      availabilityInStock: 'In Stock Only',
      availabilityOutOfStock: 'Out of Stock',
      materialLabel: 'Material / Spec:',
      colourLabel: 'Colour:',
      quoteForRate: 'Quote for Rate',
      rateOnQuote: 'Rate on Quote',
      estSubtotal: 'Est. Subtotal',
      optionsSuffix: 'options',
      stockStatuses: {
        'In Stock': 'In Stock',
        'Low Stock': 'Low Stock',
        'Out of Stock': 'Out of Stock',
        'Call to Confirm': 'Call to Confirm',
      },
    },
    modal: {
      stockCatalogPrefix: 'Stock Catalogue · Item',
      category: 'Category',
      brandType: 'Brand / Type',
      standardUnit: 'Standard Unit',
      pricingAvailability: 'Pricing & Availability',
      pricingValue: 'Confirm via Quote or In-Shop',
      application: 'Application:',
      sizeSpecLabel: 'Size / Spec',
      sizeSpecOptional: 'Optional',
      otherCustomSpec: 'Other / Custom Spec',
      customSpecPlaceholder: 'e.g. 50mm brass, 2kg tin, heavy duty...',
      quantity: 'Quantity',
      unit: 'Unit',
      addToQuoteList: 'Add to Quote List',
      walkInPickupPrefix: 'Stocked at',
    },
    trade: {
      kitsEyebrow: 'Trade & Contractor Kits',
      kitsHeading: 'Common Project Bundles',
      kitsSubtext:
        'Practical hardware combinations assembled directly from our vast stock catalogue. Untick any item you do not need and add the bundle to your Quote List in one click.',
      selectedSuffix: 'selected',
      addBundleCta: 'Add Bundle to Quote',
      parserEyebrow: 'Contractor & Procurement Tool',
      parserHeading: 'Bulk Material List Parser',
      parserSubtext:
        'Paste a raw material list from a site engineer or contractor—one item per line with optional quantities. Supports English and Banglish terms against our large Karwan Bazar stock catalogue.',
      examplesHeading: 'Supported Line Examples',
      pasteLabel: 'Paste Material List (One Item Per Line)',
      loadSample: 'Load Sample List',
      matchButton: 'Match Against Stock',
      clearButton: 'Clear',
      matchedSummarySuffix: 'matched in catalogue',
      addSelectedPrefix: 'Add Selected Matches',
      addSelectedSuffix: 'to Quote',
      colPick: 'Pick',
      colInput: 'Input Line',
      colMatched: 'Matched Stock Item',
      colQty: 'Qty',
      colStatus: 'Status',
      statusMatched: 'Matched',
      statusAskShop: 'Ask at Shop',
      noDirectMatch: 'No direct match in online catalogue',
    },
    drawer: {
      title: 'Quote List',
      tradeBadge: 'Trade Mode',
      retailBadge: 'Retail Mode',
      emptyTitle: 'Your Quote List is empty',
      emptySubtext:
        'Add products from our large Stock Catalogue, Common Project Bundles, or the Bulk Material List Parser to request current counter rates.',
      lineItemSingular: 'line item',
      lineItemPlural: 'line items',
      selectedWord: 'selected',
      clearAll: 'Clear All',
      sizeSpecLabel: 'Size / Spec',
      standardAny: 'Standard / Any',
      customOption: 'Other / Custom Spec',
      customSpecPlaceholder: 'Enter custom size or spec...',
      companyPlaceholder: 'Client / Company (optional)',
      projectRefPlaceholder: 'Project / Site Ref (optional)',
      notesPlaceholder: 'Notes (e.g. preferred collection time, special gauge)',
      sendWhatsApp: 'Send Quote on WhatsApp',
      copyMessage: 'Copy Message',
      emailQuote: 'Email Quote Request',
      printInquirySheet: 'Print Quote Sheet',
    },
    inquirySheet: {
      previewTitle: 'Official Corporate Enquiry Sheet',
      printOrPdfBtn: 'Print / Save as PDF',
      closeBtn: 'Close Preview',
      docTitle: 'CUSTOMER MATERIAL ENQUIRY / QUOTATION SHEET',
      refLabel: 'Enquiry Ref #',
      dateLabel: 'Date',
      clientLabel: 'Client / Company Name:',
      projectLabel: 'Project / Site Ref:',
      colSl: 'SL #',
      colProduct: 'Product Name',
      colBrand: 'Brand',
      colSpec: 'Size / Spec',
      colQty: 'Qty',
      colUnit: 'Unit',
      colUnitRate: 'Unit Rate (BDT)',
      colTotal: 'Total (BDT)',
      subtotalLabel: 'Subtotal / Grand Total (BDT)',
      preparedByLabel: 'Prepared / Quoted By (Janata Hardware Store)',
      footerNote: 'Rates subject to market availability at counter confirmation.',
    },
    footer: {
      shopSummary:
        'Hardware shop at Shop # 71, KBBS Super Market, 3/D Karwan Bazar, Dhaka. Browse our stock catalogue online, send your quote or order request via WhatsApp or email, or visit us at the shop.',
      visitHeading: 'Visit the Shop Counter',
      phoneLabel: 'Phone / WhatsApp',
      hoursLabel: 'Opening Hours',
      linksHeading: 'Catalogue & Links',
      linkCatalog: 'Full Stock Catalogue',
      linkCategories: 'Browse by Category',
      linkTrade: 'Project Bundles & Bulk List',
      linkClients: 'Organisations We Have Supplied',
    },
  },
  bn: {
    nav: {
      catalog: 'স্টক তালিকা',
      categories: 'ক্যাটাগরি',
      trade: 'পাইকারি ও ট্রেড',
      clients: 'ক্লায়েন্ট',
      visit: 'দোকানে আসুন',
      retail: 'খুচরা',
      tradeMode: 'ট্রেড',
      quoteList: 'কোটেশন লিস্ট',
      buyerMode: 'ক্রেতার ধরন',
      languageLabel: 'ভাষা',
    },
    hero: {
      locationLine: 'দোকান নং ৭১, কেবিবিএস সুপার মার্কেট · কারওয়ান বাজার, ঢাকা',
      stockedBadge: 'বৃহৎ স্টক ক্যাটালগ',
      headlineLine1: 'সঠিক হার্ডওয়্যার।',
      headlineLine2: 'প্রথমবারেই।',
      retailSubheadline:
        'জনতা হার্ডওয়্যার স্টোর কারওয়ান বাজারের কেবিবিএস সুপার মার্কেটের ৭১ নং দোকানে অবস্থিত একটি হার্ডওয়্যার দোকান। আমাদের বিশাল স্টক ক্যাটালগ দেখুন—তালা, দরজার ফিটিংস, আঠা, কাটিং ডিস্ক, পেরেক, স্ক্রু ও টুলস—এবং হোয়াটসঅ্যাপ বা ইমেইলে সরাসরি কোটেশন ও অর্ডারের অনুরোধ পাঠান।',
      tradeSubheadline:
        'কন্ট্রাক্টর, ইঞ্জিনিয়ার ও প্রজেক্ট প্রকিউরমেন্টের জন্য কারওয়ান বাজারের ৭১ নং দোকানে অবস্থিত হার্ডওয়্যার দোকান। আমাদের বৃহৎ স্টক ক্যাটালগ দেখুন, সাইজ বা স্পেসিফিকেশন যুক্ত করুন এবং হোয়াটসঅ্যাপ বা ইমেইলে সরাসরি কোটেশন পাঠান।',
      browseCatalogCta: 'স্টক ক্যাটালগ দেখুন',
      bulkListCta: 'বাল্ক মেটেরিয়াল তালিকা',
      suppliedByLabel: 'যাদের প্রজেক্টে আমরা হার্ডওয়্যার ও মালামাল সরবরাহ করেছি',
    },
    search: {
      title: 'হার্ডওয়্যার খুঁজুন',
      searchLabel: 'স্টক ক্যাটালগে খুঁজুন (বাংলা / Banglish / English)',
      searchPlaceholder: 'খুঁজুন: তালা, কব্জা, পেরেক, আঠা, Albion, Fevicol...',
      categoryLabel: 'ক্যাটাগরি ফিল্টার',
      allCategories: 'সব ক্যাটাগরি',
      browseCta: 'ক্যাটালগ দেখুন',
      viewResultsCta: 'ফলাফল দেখুন',
      quickSearchLabel: 'দ্রুত অনুসন্ধান:',
    },
    clients: {
      eyebrow: 'যাচাইকৃত সরবরাহ তালিকা',
      heading: 'আমরা যাদের সরবরাহ করেছি',
      subtext:
        'কারওয়ান বাজারের আমাদের দোকান থেকে ঢাকার বিভিন্ন রিয়েল এস্টেট ও প্রাতিষ্ঠানিক প্রজেক্টে তালা, ফিটিংস, আঠা এবং সাইট হার্ডওয়্যার সরবরাহ করা হয়েছে।',
      recordPrefix: 'তালিকা',
      uploadLogo: 'লোগো যুক্ত করুন',
      replaceLogo: 'পরিবর্তন',
      resetAll: 'সব লোগো রিসেট করুন',
    },
    categories: {
      eyebrow: 'বিশাল স্টক · হার্ডওয়্যার বিভাগ',
      heading: 'ক্যাটাগরি অনুযায়ী দেখুন',
      categoryOf: 'বিভাগ',
      sampleItems: 'নমুনা স্টক পণ্য',
      totalLabel: 'মোট',
      viewAllIn: 'সব দেখুন',
      itemSingular: 'টি পণ্য',
      itemPlural: 'টি পণ্য',
      names: {
        'Locks, Latches & Security Hardware': 'তালা, ল্যাচ ও সিকিউরিটি হার্ডওয়্যার',
        'Door, Window & Furniture Fittings': 'দরজা, জানালা ও ফার্নিচার ফিটিংস',
        'Adhesives, Sealants, Waterproofing & Finishes':
          'আঠা, সিল্যান্ট, ওয়াটারপ্রুফিং ও পলিশ',
        'Cutting, Grinding & Abrasives': 'কাটিং, গ্রাইন্ডিং ডিস্ক ও অ্যাব্রেসিভস',
        'Nails, Screws & Wire': 'পেরেক, স্ক্রু ও জিআই তার',
        'Hand Tools, Welding, Ladders & Plumbing/Misc':
          'হ্যান্ড টুলস, ওয়েল্ডিং, মই ও অন্যান্য',
      },
      shortLabels: {
        'Locks, Latches & Security Hardware': 'তালা ও সিকিউরিটি',
        'Door, Window & Furniture Fittings': 'দরজা ও ফার্নিচার ফিটিংস',
        'Adhesives, Sealants, Waterproofing & Finishes': 'আঠা ও ওয়াটারপ্রুফিং',
        'Cutting, Grinding & Abrasives': 'কাটিং ও অ্যাব্রেসিভস',
        'Nails, Screws & Wire': 'পেরেক, স্ক্রু ও তার',
        'Hand Tools, Welding, Ladders & Plumbing/Misc': 'হ্যান্ড টুলস ও মই',
      },
    },
    brands: {
      eyebrow: 'স্টক ব্র্যান্ড ডিরেক্টরি',
      heading: 'আমাদের স্টকের ব্র্যান্ডসমূহ',
      allBrands: 'সব ব্র্যান্ড',
      activeFilterPrefix: 'নির্বাচিত ব্র্যান্ড:',
      clearFilter: 'ফিল্টার মুছুন',
    },
    catalog: {
      eyebrow: 'সম্পূর্ণ ইন-শপ ইনভেন্টরি',
      heading: 'স্টক ক্যাটালগ',
      showingPrefix: 'দেখানো হচ্ছে',
      ofWord: 'এর মধ্যে',
      matchingSuffix: 'টি পণ্য',
      totalInStockSuffix: 'টি মোট স্টক',
      tradeHint: 'ট্রেড মোড: পাইকারি কোটেশনের জন্য বক্স, কেজি বা সাইজ নির্বাচন করুন',
      retailHint: 'বর্তমান দর ও অর্ডারের জন্য পণ্যগুলো কোটেশন লিস্টে যোগ করে হোয়াটসঅ্যাপ বা ইমেইলে পাঠান',
      clearFilters: 'সব ফিল্টার মুছুন',
      gridView: 'গ্রিড ভিউ',
      tableView: 'টেবিল ভিউ',
      allTab: 'সব',
      emptyTitle: 'কোনো মিল থাকা পণ্য পাওয়া যায়নি',
      emptySubtext: 'অন্য শব্দ দিয়ে খুঁজুন (যেমন: তালা, কব্জা, পেরেক) অথবা ফিল্টার রিসেট করুন।',
      resetAllFilters: 'সব ফিল্টার রিসেট করুন',
      unitLabel: 'একক',
      details: 'বিস্তারিত',
      addToQuote: 'কোটেশনে যোগ করুন',
      showFewer: 'কম দেখুন',
      viewFullCatalog: 'সম্পূর্ণ ক্যাটালগ দেখুন',
      tableCode: 'কোড',
      tableProduct: 'পণ্যের নাম',
      tableCategory: 'ক্যাটাগরি',
      tableStatus: 'স্টক অবস্থা',
      tableUnit: 'একক',
      tableActions: 'অ্যাকশন',
      syncLive: 'লাইভ স্টক সিঙ্কড',
      syncOffline: 'অফলাইন ক্যাটালগ দেখানো হচ্ছে',
      syncing: 'লাইভ স্টক সিঙ্ক হচ্ছে...',
      refreshStock: 'লাইভ স্টক রিফ্রেশ করুন',
      inquireRestock: 'রিস্টকের জন্য জিজ্ঞাসা',
      inquireRestockNote:
        'বর্তমানে স্টকে নেই (০ স্টক) — স্টকের অনুরোধ করতে কোটেশন লিস্টে যোগ করুন।',
      requestStock: 'স্টকের অনুরোধ করুন',
      stockRequestTag: 'স্টক অনুরোধ (বর্তমানে স্টকে নেই)',
      availabilityAll: 'সব পণ্য',
      availabilityInStock: 'শুধু স্টকে আছে',
      availabilityOutOfStock: 'স্টকে নেই',
      materialLabel: 'উপাদান / স্পেক:',
      colourLabel: 'রং:',
      quoteForRate: 'দর জানতে কোটেশন নিন',
      rateOnQuote: 'কোটেশনে দর',
      estSubtotal: 'আনুমানিক মোট',
      optionsSuffix: 'টি অপশন',
      stockStatuses: {
        'In Stock': 'স্টকে আছে',
        'Low Stock': 'স্টক কম',
        'Out of Stock': 'স্টকে নেই',
        'Call to Confirm': 'কল করে নিশ্চিত করুন',
      },
    },
    modal: {
      stockCatalogPrefix: 'স্টক ক্যাটালগ · কোড',
      category: 'ক্যাটাগরি',
      brandType: 'ব্র্যান্ড / ধরন',
      standardUnit: 'সাধারণ একক',
      pricingAvailability: 'দর ও প্রাপ্যতা',
      pricingValue: 'কোটেশন বা দোকানে নিশ্চিত করুন',
      application: 'ব্যবহার:',
      sizeSpecLabel: 'সাইজ / স্পেসিফিকেশন',
      sizeSpecOptional: 'ঐচ্ছিক',
      otherCustomSpec: 'অন্যান্য / কাস্টম সাইজ',
      customSpecPlaceholder: 'যেমন: 50mm, 1kg, হেভি ডিউটি...',
      quantity: 'পরিমাণ',
      unit: 'একক',
      addToQuoteList: 'কোটেশন লিস্টে যোগ করুন',
      walkInPickupPrefix: 'দোকানের ঠিকানা:',
    },
    trade: {
      kitsEyebrow: 'ট্রেড ও কন্ট্রাক্টর কিট',
      kitsHeading: 'প্রচলিত প্রজেক্ট বান্ডেল',
      kitsSubtext:
        'আমাদের বিশাল স্টক ক্যাটালগ থেকে সাজানো কার্যকরী হার্ডওয়্যার বান্ডেল। অপ্রয়োজনীয় পণ্য আনচেক করে এক ক্লিকে কোটেশন লিস্টে যোগ করুন।',
      selectedSuffix: 'টি নির্বাচিত',
      addBundleCta: 'বান্ডেল কোটেশনে যোগ করুন',
      parserEyebrow: 'কন্ট্রাক্টর ও প্রকিউরমেন্ট টুল',
      parserHeading: 'বাল্ক মেটেরিয়াল লিস্ট পার্সার',
      parserSubtext:
        'সাইট ইঞ্জিনিয়ার বা কন্ট্রাক্টরের পণ্যের তালিকা প্রতি লাইনে একটি করে পেস্ট করুন। ইংরেজি ও বাংলিশ শব্দ স্বয়ংক্রিয়ভাবে আমাদের বৃহৎ স্টক ক্যাটালগের সাথে মিলিয়ে নেওয়া হবে।',
      examplesHeading: 'উদাহরণ ফরম্যাট',
      pasteLabel: 'মালামালের তালিকা পেস্ট করুন (প্রতি লাইনে একটি)',
      loadSample: 'নমুনা তালিকা লোড করুন',
      matchButton: 'স্টকের সাথে মিলান',
      clearButton: 'মুছুন',
      matchedSummarySuffix: 'টি লাইন স্টকের সাথে মিলেছে',
      addSelectedPrefix: 'নির্বাচিত পণ্য',
      addSelectedSuffix: 'কোটেশনে যোগ করুন',
      colPick: 'নির্বাচন',
      colInput: 'আপনার লাইন',
      colMatched: 'মিলে যাওয়া স্টক পণ্য',
      colQty: 'পরিমাণ',
      colStatus: 'অবস্থা',
      statusMatched: 'মিলেছে',
      statusAskShop: 'দোকানে জিজ্ঞাসা করুন',
      noDirectMatch: 'অনলাইন ক্যাটালগে সরাসরি মিল পাওয়া যায়নি',
    },
    drawer: {
      title: 'কোটেশন লিস্ট',
      tradeBadge: 'ট্রেড মোড',
      retailBadge: 'খুচরা মোড',
      emptyTitle: 'আপনার কোটেশন লিস্ট খালি',
      emptySubtext:
        'বর্তমান বাজারদর ও স্টক জানতে ক্যাটালগ, প্রজেক্ট বান্ডেল অথবা বাল্ক লিস্ট থেকে পণ্য যোগ করুন।',
      lineItemSingular: 'টি আইটেম',
      lineItemPlural: 'টি আইটেম',
      selectedWord: 'নির্বাচিত',
      clearAll: 'সব মুছুন',
      sizeSpecLabel: 'সাইজ / স্পেক',
      standardAny: 'Standard / Any',
      customOption: 'কাস্টম স্পেক',
      customSpecPlaceholder: 'কাস্টম সাইজ বা স্পেক লিখুন...',
      companyPlaceholder: 'আপনার নাম / প্রতিষ্ঠানের নাম (ঐচ্ছিক)',
      projectRefPlaceholder: 'প্রজেক্ট / সাইট রেফারেন্স (ঐচ্ছিক)',
      notesPlaceholder: 'অতিরিক্ত নোট (যেমন: পিকআপের সময় বা নির্দিষ্ট গেজ)',
      sendWhatsApp: 'হোয়াটসঅ্যাপে কোটেশন পাঠান',
      copyMessage: 'মেসেজ কপি করুন',
      emailQuote: 'ইমেইলে কোটেশন পাঠান',
      printInquirySheet: 'কোটেশন শিট প্রিন্ট / PDF',
    },
    inquirySheet: {
      previewTitle: 'অফিশিয়াল কর্পোরেট ইনকোয়ারি শিট',
      printOrPdfBtn: 'প্রিন্ট / PDF সংরক্ষণ করুন',
      closeBtn: 'বন্ধ করুন',
      docTitle: 'CUSTOMER MATERIAL ENQUIRY / QUOTATION SHEET',
      refLabel: 'Enquiry Ref #',
      dateLabel: 'Date',
      clientLabel: 'Client / Company Name:',
      projectLabel: 'Project / Site Ref:',
      colSl: 'SL #',
      colProduct: 'Product Name',
      colBrand: 'Brand',
      colSpec: 'Size / Spec',
      colQty: 'Qty',
      colUnit: 'Unit',
      colUnitRate: 'Unit Rate (BDT)',
      colTotal: 'Total (BDT)',
      subtotalLabel: 'Subtotal / Grand Total (BDT)',
      preparedByLabel: 'Prepared / Quoted By (Janata Hardware Store)',
      footerNote: 'Rates subject to market availability at counter confirmation.',
    },
    footer: {
      shopSummary:
        '৩/ডি, কারওয়ান বাজারের কেবিবিএস সুপার মার্কেটের ৭১ নং দোকানে অবস্থিত হার্ডওয়্যার দোকান। অনলাইনে আমাদের স্টক ক্যাটালগ দেখুন, হোয়াটসঅ্যাপ বা ইমেইলে কোটেশন ও অর্ডারের অনুরোধ পাঠান, অথবা সরাসরি দোকানে যোগাযোগ করুন।',
      visitHeading: 'দোকানের ঠিকানা ও যোগাযোগ',
      phoneLabel: 'ফোন / হোয়াটসঅ্যাপ',
      hoursLabel: 'দোকান খোলার সময়',
      linksHeading: 'ক্যাটালগ ও লিংক',
      linkCatalog: 'সম্পূর্ণ স্টক ক্যাটালগ',
      linkCategories: 'ক্যাটাগরি অনুযায়ী দেখুন',
      linkTrade: 'প্রজেক্ট বান্ডেল ও বাল্ক লিস্ট',
      linkClients: 'আমরা যাদের সরবরাহ করেছি',
    },
  },
};
