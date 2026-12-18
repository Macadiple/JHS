import type { CategoryName, StockStatus } from './catalog';

export type Language = 'en' | 'bn';

export interface Translations {
  nav: {
    catalog: string;
    clients: string;
    trade: string;
    visit: string;
    quoteList: string;
    callShop: string;
    languageLabel: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    locationLine: string;
    stockedBadge: string;
    headlineLine1: string;
    headlineLine2: string;
    subheadline: string;
    browseCatalogCta: string;
    tradeEnquiryCta: string;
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
  };
  categories: {
    names: Record<CategoryName, string>;
    shortLabels: Record<CategoryName, string>;
  };
  brands: {
    heading: string;
    allBrands: string;
    activeFilterPrefix: string;
    clearFilter: string;
    marqueeHint: string;
    moreBrands: string;
    lessBrands: string;
  };
  catalog: {
    eyebrow: string;
    heading: string;
    rateNote: string;
    showingPrefix: string;
    ofWord: string;
    itemsWord: string;
    clearFilters: string;
    gridView: string;
    tableView: string;
    allCategoriesOption: string;
    emptyTitle: string;
    comingSoonTitle: string;
    emptySubtext: string;
    emptyWhatsAppCta: string;
    noMatchBefore: string;
    noMatchAfter: string;
    askOnWhatsApp: string;
    loadErrorMessage: string;
    loadErrorEmptyMessage: string;
    tryAgain: string;
    loadingCatalogLabel: string;
    resetAllFilters: string;
    unitLabel: string;
    details: string;
    requestPrice: string;
    addedFeedback: string;
    inQuote: string;
    addedToast: string;
    browseMore: string;
    showLess: string;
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
    inquireRestockNote: string;
    requestStock: string;
    stockRequestTag: string;
    availabilityAll: string;
    availabilityInStock: string;
    availabilityOutOfStock: string;
    sendPhotoCta: string;
    badgeNew: string;
    badgePopular: string;
    popularFilterChip: string;
    materialLabel: string;
    colourLabel: string;
    resetVariant: string;
    rateOnQuote: string;
    optionsSuffix: string;
    perPrefix: string;
    unitNames: Record<string, string>;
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
    sizeLabel: string;
    thicknessLabel: string;
    quantity: string;
    unit: string;
    requestPriceBtn: string;
    addToQuoteListBtn: string;
    walkInPickupPrefix: string;
    oftenBoughtWith: string;
    relatedInStock: string;
    relatedAddBtn: string;
    relatedAddedBtn: string;
  };
  trade: {
    kitsEyebrow: string;
    kitsHeading: string;
    kitsSubtext: string;
    selectedSuffix: string;
    addBundleCta: string;
    enquiryEyebrow: string;
    enquiryHeading: string;
    enquirySubtext: string;
    enquiryHighlights: string[];
    nameLabel: string;
    namePlaceholder: string;
    companyLabel: string;
    companyPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    locationLabel: string;
    locationPlaceholder: string;
    itemsLabel: string;
    itemsPlaceholder: string;
    requiredTag: string;
    optionalTag: string;
    sendWhatsAppBtn: string;
    sendEmailBtn: string;
    boqNote: string;
    boqWhatsAppBtn: string;
    errNameRequired: string;
    errPhoneRequired: string;
    errItemsRequired: string;
    enquirySentToast: string;
  };
  drawer: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptySubtext: string;
    lineItemSingular: string;
    lineItemPlural: string;
    selectedWord: string;
    clearAll: string;
    clearAllConfirm: string;
    sizeSpecLabel: string;
    sizeLabel: string;
    thicknessLabel: string;
    unitLabel: string;
    standardAny: string;
    addAnotherVariant: string;
    variantLabel: string;
    removeItem: string;
    qtyInputAria: string;
    decreaseQtyAria: string;
    increaseQtyAria: string;
    closeDrawerAria: string;
    openingWhatsAppToast: string;
    openingEmailToast: string;
    copiedToast: string;
    emptyActionToast: string;
    addDetailsToggle: string;
    clearSavedInfo: string;
    savedInfoClearedToast: string;
    companyPlaceholder: string;
    phonePlaceholder: string;
    projectRefPlaceholder: string;
    notesPlaceholder: string;
    sendWhatsApp: string;
    copyMessage: string;
    emailQuote: string;
    printInquirySheet: string;
    replyRatesNote: string;
    unlistedItemTag: string;
    saveThisQuote: string;
    saveLabelPlaceholder: string;
    saveBtn: string;
    cancelBtn: string;
    savedQuotesToggle: string;
    savedOnDeviceNote: string;
    noSavedQuotes: string;
    sentTag: string;
    reorderBtn: string;
    renameBtn: string;
    deleteBtn: string;
    tapAgainConfirm: string;
    replaceOrAddPrompt: string;
    replaceListBtn: string;
    addToListBtn: string;
    clearAllSavedBtn: string;
    quoteSavedToast: string;
    quoteDuplicateToast: string;
    quoteLimitEvictedToast: string;
    quoteLoadedToast: string;
    quoteMergedToast: string;
    quoteRenamedToast: string;
    quoteDeletedToast: string;
    savedQuotesClearedToast: string;
  };
  inquirySheet: {
    previewTitle: string;
    printOrPdfBtn: string;
    closeBtn: string;
    docTitle: string;
    refLabel: string;
    dateLabel: string;
    clientLabel: string;
    phoneLabel: string;
    projectLabel: string;
    colSl: string;
    colProduct: string;
    colBrand: string;
    colSpec: string;
    colQty: string;
    colUnit: string;
    colNote: string;
    preparedByLabel: string;
    footerNote: string;
    printFooterLine: string;
    printFallbackDownloadedToast: string;
  };
  footer: {
    eyebrow: string;
    heading: string;
    shopSummary: string;
    addressLabel: string;
    phoneLabel: string;
    emailLabel: string;
    hoursLabel: string;
    callCta: string;
    whatsappCta: string;
    directionsCta: string;
    mapTitle: string;
    loadMapCta: string;
    openInMapsCta: string;
    openNowBadge: string;
    closedNowBadge: string;
    todayLabel: string;
    copyrightText: string;
    linksHeading: string;
    linkCatalog: string;
    linkClients: string;
    linkTrade: string;
    linkVisit: string;
  };
  floating: {
    callLabel: string;
    whatsappLabel: string;
    quoteLabel: string;
    viewQuoteBar: string;
    backToTopAria: string;
    whatsappGreeting: string;
    whatsappAria: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    nav: {
      catalog: 'Catalogue',
      clients: 'Clients',
      trade: 'Trade Enquiries',
      visit: 'Visit Shop',
      quoteList: 'Quote List',
      callShop: 'Call Shop',
      languageLabel: 'Language',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    hero: {
      locationLine: 'Shop # 71, KBBS Super Market · Karwan Bazar, Dhaka',
      stockedBadge: 'Karwan Bazar Hardware Stockist',
      headlineLine1: 'RIGHT HARDWARE.',
      headlineLine2: 'FIRST TIME.',
      subheadline:
        'Browse our Karwan Bazar hardware catalogue—locks, door fittings, adhesives, cutting discs, fasteners, and tools—build your quote list, and request current market rates directly via WhatsApp, email, or a printable enquiry sheet.',
      browseCatalogCta: 'Browse Stock Catalogue',
      tradeEnquiryCta: 'Trade Enquiries',
      suppliedByLabel: 'Supplied Hardware & Materials for Projects By',
    },
    search: {
      title: 'FIND HARDWARE',
      searchLabel: 'Search Catalogue (EN / বাং)',
      searchPlaceholder: 'Try Albion, SS hinges, tala, kobja, Fevicol, তালা, কাটিং ডিস্ক...',
      categoryLabel: 'Category',
      allCategories: 'All Categories',
      browseCta: 'Browse Catalogue',
      viewResultsCta: 'View Results',
      quickSearchLabel: 'Quick Search:',
    },
    clients: {
      eyebrow: 'Verified Supply Record',
      heading: 'Organisations We Have Supplied',
      subtext:
        'Institutional and real-estate buyers supplied with locks, architectural fittings, adhesives, and site hardware from our Karwan Bazar shop.',
    },
    categories: {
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
      heading: 'Featured Brands',
      allBrands: 'All Brands',
      activeFilterPrefix: 'Filtering by brand:',
      clearFilter: 'Clear Filter',
      marqueeHint: 'Click any brand to filter the catalogue',
      moreBrands: 'More brands',
      lessBrands: 'Less brands',
    },
    catalog: {
      eyebrow: 'Complete Shop Inventory',
      heading: 'Stock Catalogue',
      rateNote:
        'Prices depend on quantity and market rate. Send a quote request and we will reply on WhatsApp.',
      showingPrefix: 'Showing',
      ofWord: 'of',
      itemsWord: 'items',
      clearFilters: 'Clear Filters',
      gridView: 'Grid View',
      tableView: 'Table View',
      allCategoriesOption: 'All Categories',
      emptyTitle: 'No exact match. Send us a quote request with the item name and we will find it',
      comingSoonTitle: 'More items coming soon',
      emptySubtext:
        'Our Karwan Bazar shop stocks additional sizes and fittings beyond the online list. Message us on WhatsApp with the item name or reset your filters.',
      emptyWhatsAppCta: 'Send Item Name on WhatsApp',
      noMatchBefore: "No match for '",
      noMatchAfter: "'. Can't find it? Ask us on WhatsApp.",
      askOnWhatsApp: 'Ask us on WhatsApp',
      loadErrorMessage:
        "Couldn't load the live stock sheet. Showing our saved catalogue below.",
      loadErrorEmptyMessage:
        "Couldn't load the catalogue right now. Please try again or ask us on WhatsApp.",
      tryAgain: 'Try again',
      loadingCatalogLabel: 'Loading catalogue items...',
      resetAllFilters: 'Reset All Filters',
      unitLabel: 'Unit',
      details: 'Details',
      requestPrice: 'Request Price',
      inQuote: 'In Quote',
      addedFeedback: 'Added',
      addedToast: 'Added to quote',
      browseMore: 'Browse More',
      showLess: 'Show Less',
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
      inquireRestockNote:
        'Currently out of stock (0 available) — click Request Stock to add this item to your Quote List for restock confirmation.',
      requestStock: 'Request Stock',
      stockRequestTag: 'Stock Request (Currently Out of Stock)',
      availabilityAll: 'All',
      availabilityInStock: 'In Stock',
      availabilityOutOfStock: 'Out of Stock',
      sendPhotoCta: "Don't know the name? Send us a photo",
      badgeNew: 'New',
      badgePopular: 'Popular',
      popularFilterChip: 'Popular',
      materialLabel: 'Material / Spec:',
      colourLabel: 'Colour:',
      resetVariant: 'Reset / All',
      rateOnQuote: 'Confirm via Quote / WhatsApp',
      optionsSuffix: 'options',
      perPrefix: 'per',
      unitNames: {
        Piece: 'piece',
        Box: 'box',
        Kg: 'kg',
        Pack: 'pack',
        Tin: 'tin',
        Roll: 'roll',
        Pair: 'pair',
        Tube: 'tube',
        Can: 'can',
        Bottle: 'bottle',
        Sheet: 'sheet',
        Set: 'set',
        Jar: 'jar',
        Carton: 'carton',
      },
      stockStatuses: {
        'In Stock': 'In Stock',
        'Low Stock': 'Low Stock',
        'Out of Stock': 'Out of Stock',
        'Call to Confirm': 'Call to Confirm',
      },
    },
    modal: {
      stockCatalogPrefix: 'Stock Catalogue',
      category: 'Category',
      brandType: 'Brand / Type',
      standardUnit: 'Standard Unit',
      pricingAvailability: 'Availability & Rate',
      pricingValue: 'Confirm via Quote / WhatsApp',
      application: 'Application:',
      sizeSpecLabel: 'Size / Spec',
      sizeSpecOptional: 'Optional',
      sizeLabel: 'Size',
      thicknessLabel: 'Thickness',
      quantity: 'Quantity',
      unit: 'Unit',
      requestPriceBtn: 'Request Price',
      addToQuoteListBtn: 'Add to Quote List',
      walkInPickupPrefix: 'Stocked at',
      oftenBoughtWith: 'Often bought with',
      relatedInStock: 'In stock',
      relatedAddBtn: 'Add',
      relatedAddedBtn: 'Added',
    },
    trade: {
      kitsEyebrow: 'Trade & Contractor Kits',
      kitsHeading: 'Common Project Bundles',
      kitsSubtext:
        'Practical hardware combinations assembled directly from our stock catalogue. Untick any item you do not need and add the bundle to your Quote List in one click.',
      selectedSuffix: 'selected',
      addBundleCta: 'Add Bundle to Quote',
      enquiryEyebrow: 'Contractors, Engineers & Developers',
      enquiryHeading: 'Trade Enquiries',
      enquirySubtext:
        'Sending a site requirement or bulk hardware schedule? Fill in your project details and item quantities below—we will respond quickly on WhatsApp or email with current market rates and ready-stock confirmation.',
      enquiryHighlights: [
        'Fast counter-rate quotes for project sites & corporate buyers',
        'Full stock of locksets, fittings, adhesives, discs & consumables',
        'Karwan Bazar dispatch or walk-in pickup at Shop # 71',
      ],
      nameLabel: 'Name',
      namePlaceholder: 'Your full name',
      companyLabel: 'Company',
      companyPlaceholder: 'Company / developer / contractor (optional)',
      phoneLabel: 'Phone',
      phonePlaceholder: 'e.g. +880 17XX-XXXXXX',
      locationLabel: 'Project or Site Location',
      locationPlaceholder: 'e.g. Gulshan, Dhanmondi, Uttara (optional)',
      itemsLabel: 'Items & Quantities',
      itemsPlaceholder:
        'Example:\n- Albion Door Cylinder Lock x 20 pcs\n- 4" SS Hinges (4mm) x 40 pairs\n- Fevicol-SH 5kg x 6 tins',
      requiredTag: 'Required',
      optionalTag: 'Optional',
      sendWhatsAppBtn: 'Send Enquiry on WhatsApp',
      sendEmailBtn: 'Send via Email',
      boqNote: 'Have a BOQ photo? Send it on WhatsApp after this message.',
      boqWhatsAppBtn: 'Send BOQ Photo on WhatsApp',
      errNameRequired: 'Please enter your name.',
      errPhoneRequired: 'Please enter a valid phone number.',
      errItemsRequired: 'Please list the items and quantities you need.',
      enquirySentToast: 'Opening WhatsApp with your Trade Enquiry...',
    },
    drawer: {
      title: 'Quote List',
      subtitle: 'Enquiry & Rate Request',
      emptyTitle: 'Your Quote List is empty',
      emptySubtext:
        'Add products from our Stock Catalogue or Common Project Bundles to request current market rates via WhatsApp, email, or a printable enquiry sheet.',
      lineItemSingular: 'line item',
      lineItemPlural: 'line items',
      selectedWord: 'selected',
      clearAll: 'Clear All',
      clearAllConfirm: 'Tap again to clear',
      sizeSpecLabel: 'Size / Spec',
      sizeLabel: 'Size',
      thicknessLabel: 'Thickness',
      unitLabel: 'Unit',
      standardAny: 'Standard / Any',
      addAnotherVariant: '+ Another finish / size',
      variantLabel: 'Finish / Spec',
      removeItem: 'Remove',
      qtyInputAria: 'Quantity',
      decreaseQtyAria: 'Decrease quantity',
      increaseQtyAria: 'Increase quantity',
      closeDrawerAria: 'Close Quote List',
      openingWhatsAppToast: 'Opening WhatsApp with your quote...',
      openingEmailToast: 'Opening email draft...',
      copiedToast: 'Quote copied to clipboard.',
      emptyActionToast: 'Add at least one item to your Quote List first.',
      addDetailsToggle: 'Add details (optional)',
      clearSavedInfo: 'Clear saved info',
      savedInfoClearedToast: 'Saved buyer details cleared.',
      companyPlaceholder: 'Client / Company (optional)',
      phonePlaceholder: 'Your phone (optional)',
      projectRefPlaceholder: 'Project / Site Ref (optional)',
      notesPlaceholder: 'Notes (e.g. preferred collection time, special gauge)',
      sendWhatsApp: 'Send Quote on WhatsApp',
      copyMessage: 'Copy Message',
      emailQuote: 'Email Quote Request',
      printInquirySheet: 'Print / Save as PDF',
      replyRatesNote: "We'll reply with current rates on WhatsApp.",
      unlistedItemTag: "No longer listed, we'll confirm on WhatsApp",
      saveThisQuote: 'Save this quote',
      saveLabelPlaceholder: 'Quote label (e.g. Gulshan site)',
      saveBtn: 'Save',
      cancelBtn: 'Cancel',
      savedQuotesToggle: 'Saved quotes',
      savedOnDeviceNote: 'Saved on this device only.',
      noSavedQuotes: 'No saved quotes yet.',
      sentTag: 'Sent',
      reorderBtn: 'Reorder',
      renameBtn: 'Rename',
      deleteBtn: 'Delete',
      tapAgainConfirm: 'Tap again to confirm',
      replaceOrAddPrompt: 'Replace current list or add to it?',
      replaceListBtn: 'Replace',
      addToListBtn: 'Add to list',
      clearAllSavedBtn: 'Clear all saved quotes',
      quoteSavedToast: 'Quote saved on this device.',
      quoteDuplicateToast: 'This quote is already saved.',
      quoteLimitEvictedToast: 'Quote saved. Oldest saved quote removed (max 10).',
      quoteLoadedToast: 'Saved quote loaded.',
      quoteMergedToast: 'Added saved quote items to your current list.',
      quoteRenamedToast: 'Saved quote renamed.',
      quoteDeletedToast: 'Saved quote deleted.',
      savedQuotesClearedToast: 'All saved quotes cleared.',
    },
    inquirySheet: {
      previewTitle: 'Printable Quote Sheet',
      printOrPdfBtn: 'Print / Save as PDF',
      closeBtn: 'Close Preview',
      docTitle: 'QUOTE LIST',
      refLabel: 'Ref #',
      dateLabel: 'Date',
      clientLabel: 'Client / Company:',
      phoneLabel: 'Phone:',
      projectLabel: 'Project / Site:',
      colSl: '#',
      colProduct: 'Item',
      colBrand: 'Brand',
      colSpec: 'Size / Spec',
      colQty: 'Qty',
      colUnit: 'Unit',
      colNote: 'Note',
      preparedByLabel: 'Prepared / Quoted By (Janata Hardware Store)',
      footerNote:
        'Prices are confirmed on WhatsApp. +8801611522674',
      printFooterLine: 'Prices are confirmed on WhatsApp. +8801611522674',
      printFallbackDownloadedToast:
        'Downloaded printable quote sheet. Open the file to print or save as PDF.',
    },
    footer: {
      eyebrow: 'Karwan Bazar · Dhaka',
      heading: 'Visit Shop',
      shopSummary:
        'Hardware shop at Shop # 71, KBBS Super Market, Karwan Bazar, Dhaka. Browse our catalogue online, send your quote request on WhatsApp or email, or visit the counter directly.',
      addressLabel: 'Shop Address',
      phoneLabel: 'Call / WhatsApp',
      emailLabel: 'Email',
      hoursLabel: 'Opening Hours',
      callCta: 'Call Now',
      whatsappCta: 'WhatsApp',
      directionsCta: 'Get Directions',
      mapTitle: 'Janata Hardware Store Location on Google Maps',
      loadMapCta: 'Load Map',
      openInMapsCta: 'Open in Google Maps',
      openNowBadge: 'Open now',
      closedNowBadge: 'Closed now',
      todayLabel: 'Today',
      copyrightText: '© 2026 Janata Hardware Store',
      linksHeading: 'Quick Links',
      linkCatalog: 'Catalogue',
      linkClients: 'Clients',
      linkTrade: 'Trade Enquiries',
      linkVisit: 'Visit Shop',
    },
    floating: {
      callLabel: 'Call',
      whatsappLabel: 'WhatsApp',
      quoteLabel: 'Quote',
      viewQuoteBar: 'View Quote',
      backToTopAria: 'Back to top',
      whatsappGreeting:
        'Assalamu Alaikum, Janata Hardware Store. I would like to enquire about hardware items and current rates.',
      whatsappAria: 'Chat with Janata Hardware Store on WhatsApp',
    },
  },
  bn: {
    nav: {
      catalog: 'স্টক তালিকা',
      clients: 'ক্লায়েন্ট',
      trade: 'ট্রেড এনকোয়ারি',
      visit: 'দোকানে আসুন',
      quoteList: 'কোটেশন লিস্ট',
      callShop: 'কল করুন',
      languageLabel: 'ভাষা',
      openMenu: 'মেনু খুলুন',
      closeMenu: 'মেনু বন্ধ করুন',
    },
    hero: {
      locationLine: 'দোকান নং ৭১, কেবিবিএস সুপার মার্কেট · কারওয়ান বাজার, ঢাকা',
      stockedBadge: 'কারওয়ান বাজার হার্ডওয়্যার স্টকিস্ট',
      headlineLine1: 'সঠিক হার্ডওয়্যার।',
      headlineLine2: 'প্রথমবারেই।',
      subheadline:
        'কারওয়ান বাজারের আমাদের হার্ডওয়্যার ক্যাটালগ দেখুন—তালা, দরজার ফিটিংস, আঠা, কাটিং ডিস্ক, স্ক্রু-পেরেক ও টুলস—কোটেশন লিস্ট তৈরি করুন এবং হোয়াটসঅ্যাপ, ইমেইল বা প্রিন্টযোগ্য শিটের মাধ্যমে বর্তমান দর জানুন।',
      browseCatalogCta: 'স্টক ক্যাটালগ দেখুন',
      tradeEnquiryCta: 'ট্রেড এনকোয়ারি',
      suppliedByLabel: 'যাদের প্রজেক্টে আমরা হার্ডওয়্যার ও মালামাল সরবরাহ করেছি',
    },
    search: {
      title: 'হার্ডওয়্যার খুঁজুন',
      searchLabel: 'ক্যাটালগে খুঁজুন (বাংলা / EN)',
      searchPlaceholder: 'খুঁজুন: তালা, কব্জা, হাতল, আঠা, স্ক্রু, কাটিং ডিস্ক, Albion, Fevicol...',
      categoryLabel: 'ক্যাটাগরি',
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
    },
    categories: {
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
      heading: 'জনপ্রিয় ব্র্যান্ডসমূহ',
      allBrands: 'সব ব্র্যান্ড',
      activeFilterPrefix: 'নির্বাচিত ব্র্যান্ড:',
      clearFilter: 'ফিল্টার মুছুন',
      marqueeHint: 'ক্যাটালগ ফিল্টার করতে যেকোনো ব্র্যান্ডে ক্লিক করুন',
      moreBrands: 'আরও ব্র্যান্ড',
      lessBrands: 'কম দেখুন',
    },
    catalog: {
      eyebrow: 'সম্পূর্ণ ইন-শপ ইনভেন্টরি',
      heading: 'স্টক ক্যাটালগ',
      rateNote:
        'পরিমাণ ও বাজারদরের ওপর দাম নির্ভর করে। কোটেশন অনুরোধ পাঠান—আমরা হোয়াটসঅ্যাপে উত্তর দেব।',
      showingPrefix: 'দেখানো হচ্ছে',
      ofWord: 'এর মধ্যে',
      itemsWord: 'টি পণ্য',
      clearFilters: 'সব ফিল্টার মুছুন',
      gridView: 'গ্রিড ভিউ',
      tableView: 'টেবিল ভিউ',
      allCategoriesOption: 'সব ক্যাটাগরি',
      emptyTitle: 'সরাসরি মিল পাওয়া যায়নি। পণ্যের নাম লিখে আমাদের কোটেশন অনুরোধ পাঠান—আমরা খুঁজে দেব',
      comingSoonTitle: 'শীঘ্রই আরও পণ্য যুক্ত হচ্ছে',
      emptySubtext:
        'অনলাইন তালিকার বাইরেও আমাদের কারওয়ান বাজারের দোকানে আরও অনেক সাইজ ও ফিটিংস স্টকে থাকে। পণ্যের নাম লিখে হোয়াটসঅ্যাপ করুন অথবা ফিল্টার রিসেট করুন।',
      emptyWhatsAppCta: 'হোয়াটসঅ্যাপে পণ্যের নাম পাঠান',
      noMatchBefore: "'",
      noMatchAfter: "'-এর সাথে কোনো মিল পাওয়া যায়নি। খুঁজে পাচ্ছেন না? হোয়াটসঅ্যাপে আমাদের জিজ্ঞাসা করুন।",
      askOnWhatsApp: 'হোয়াটসঅ্যাপে জিজ্ঞাসা করুন',
      loadErrorMessage:
        'লাইভ স্টক শিট লোড করা যায়নি। নিচে সংরক্ষিত ক্যাটালগ দেখানো হচ্ছে।',
      loadErrorEmptyMessage:
        'এই মুহূর্তে ক্যাটালগ লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন অথবা হোয়াটসঅ্যাপে জিজ্ঞাসা করুন।',
      tryAgain: 'আবার চেষ্টা করুন',
      loadingCatalogLabel: 'ক্যাটালগ লোড হচ্ছে...',
      resetAllFilters: 'সব ফিল্টার রিসেট করুন',
      unitLabel: 'একক',
      details: 'বিস্তারিত',
      requestPrice: 'দর জানুন',
      inQuote: 'কোটেশনে আছে',
      addedFeedback: 'যুক্ত হয়েছে',
      addedToast: 'কোটেশনে যুক্ত হয়েছে',
      browseMore: 'আরও দেখুন',
      showLess: 'কম দেখুন',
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
      inquireRestockNote:
        'বর্তমানে স্টকে নেই (০ স্টক) — স্টকের অনুরোধ করতে কোটেশন লিস্টে যোগ করুন।',
      requestStock: 'স্টকের অনুরোধ করুন',
      stockRequestTag: 'স্টক অনুরোধ (বর্তমানে স্টকে নেই)',
      availabilityAll: 'সব',
      availabilityInStock: 'স্টকে আছে',
      availabilityOutOfStock: 'স্টকে নেই',
      sendPhotoCta: 'নাম জানেন না? ছবি পাঠান',
      badgeNew: 'নতুন',
      badgePopular: 'জনপ্রিয়',
      popularFilterChip: 'জনপ্রিয়',
      materialLabel: 'উপাদান / স্পেক:',
      colourLabel: 'রং:',
      resetVariant: 'সব দেখুন',
      rateOnQuote: 'কোটেশন বা হোয়াটসঅ্যাপে দর জানুন',
      optionsSuffix: 'টি অপশন',
      perPrefix: 'প্রতি',
      unitNames: {
        Piece: 'পিস',
        Box: 'বক্স',
        Kg: 'কেজি',
        Pack: 'প্যাক',
        Tin: 'টিন',
        Roll: 'রোল',
        Pair: 'জোড়া',
        Tube: 'টিউব',
        Can: 'ক্যান',
        Bottle: 'বোতল',
        Sheet: 'শিট',
        Set: 'সেট',
        Jar: 'জার',
        Carton: 'কার্টন',
      },
      stockStatuses: {
        'In Stock': 'স্টকে আছে',
        'Low Stock': 'স্টক কম',
        'Out of Stock': 'স্টকে নেই',
        'Call to Confirm': 'কল করে নিশ্চিত করুন',
      },
    },
    modal: {
      stockCatalogPrefix: 'স্টক ক্যাটালগ',
      category: 'ক্যাটাগরি',
      brandType: 'ব্র্যান্ড / ধরন',
      standardUnit: 'সাধারণ একক',
      pricingAvailability: 'প্রাপ্যতা ও দর',
      pricingValue: 'কোটেশন বা হোয়াটসঅ্যাপে নিশ্চিত করুন',
      application: 'ব্যবহার:',
      sizeSpecLabel: 'সাইজ / স্পেসিফিকেশন',
      sizeSpecOptional: 'ঐচ্ছিক',
      sizeLabel: 'সাইজ',
      thicknessLabel: 'পুরুত্ব',
      quantity: 'পরিমাণ',
      unit: 'একক',
      requestPriceBtn: 'দর জানতে চান',
      addToQuoteListBtn: 'কোটেশন লিস্টে যোগ করুন',
      walkInPickupPrefix: 'দোকানের ঠিকানা:',
      oftenBoughtWith: 'এর সাথে প্রায়ই কেনা হয়',
      relatedInStock: 'স্টকে আছে',
      relatedAddBtn: 'যোগ করুন',
      relatedAddedBtn: 'যুক্ত হয়েছে',
    },
    trade: {
      kitsEyebrow: 'ট্রেড ও কন্ট্রাক্টর কিট',
      kitsHeading: 'প্রচলিত প্রজেক্ট বান্ডেল',
      kitsSubtext:
        'আমাদের স্টক ক্যাটালগ থেকে সাজানো কার্যকরী হার্ডওয়্যার বান্ডেল। অপ্রয়োজনীয় পণ্য আনচেক করে এক ক্লিকে কোটেশন লিস্টে যোগ করুন।',
      selectedSuffix: 'টি নির্বাচিত',
      addBundleCta: 'বান্ডেল কোটেশনে যোগ করুন',
      enquiryEyebrow: 'কন্ট্রাক্টর, ইঞ্জিনিয়ার ও ডেভেলপার',
      enquiryHeading: 'ট্রেড এনকোয়ারি',
      enquirySubtext:
        'প্রজেক্ট সাইট বা পাইকারি হার্ডওয়্যার তালিকার জন্য নিচের ফর্মটি পূরণ করুন—আমরা দ্রুত হোয়াটসঅ্যাপ বা ইমেইলে বর্তমান বাজারদর ও স্টকের তথ্য জানাব।',
      enquiryHighlights: [
        'প্রজেক্ট সাইট ও কর্পোরেট ক্রেতাদের জন্য দ্রুত কাউন্টার দর',
        'তালা, ফিটিংস, আঠা, ডিস্ক ও সাইট মালামালের সম্পূর্ণ স্টক',
        'কারওয়ান বাজার দোকান নং ৭১ থেকে সরাসরি সংগ্রহ বা ডিসপ্যাচ',
      ],
      nameLabel: 'নাম',
      namePlaceholder: 'আপনার পূর্ণ নাম',
      companyLabel: 'প্রতিষ্ঠানের নাম',
      companyPlaceholder: 'কোম্পানি / ডেভেলপার / কন্ট্রাক্টর (ঐচ্ছিক)',
      phoneLabel: 'ফোন নম্বর',
      phonePlaceholder: 'যেমন: +880 17XX-XXXXXX',
      locationLabel: 'প্রজেক্ট বা সাইটের অবস্থান',
      locationPlaceholder: 'যেমন: গুলশান, ধানমন্ডি, উত্তরা (ঐচ্ছিক)',
      itemsLabel: 'পণ্যের তালিকা ও পরিমাণ',
      itemsPlaceholder:
        'উদাহরণ:\n- Albion Door Cylinder Lock × ২০ পিস\n- ৪" এসএস কব্জা (৪ মিমি) × ৪০ জোড়া\n- Fevicol-SH ৫ কেজি × ৬ টিন',
      requiredTag: 'আবশ্যক',
      optionalTag: 'ঐচ্ছিক',
      sendWhatsAppBtn: 'হোয়াটসঅ্যাপে এনকোয়ারি পাঠান',
      sendEmailBtn: 'ইমেইলে পাঠান',
      boqNote: 'আপনার কাছে BOQ ছবি আছে? এই মেসেজের পরে হোয়াটসঅ্যাপে পাঠিয়ে দিন।',
      boqWhatsAppBtn: 'হোয়াটসঅ্যাপে BOQ ছবি পাঠান',
      errNameRequired: 'অনুগ্রহ করে আপনার নাম লিখুন।',
      errPhoneRequired: 'অনুগ্রহ করে একটি সঠিক ফোন নম্বর লিখুন।',
      errItemsRequired: 'অনুগ্রহ করে প্রয়োজনীয় পণ্য ও পরিমাণ লিখুন।',
      enquirySentToast: 'আপনার ট্রেড এনকোয়ারি নিয়ে হোয়াটসঅ্যাপ খোলা হচ্ছে...',
    },
    drawer: {
      title: 'কোটেশন লিস্ট',
      subtitle: 'এনকোয়ারি ও দর অনুরোধ',
      emptyTitle: 'আপনার কোটেশন লিস্ট খালি',
      emptySubtext:
        'বর্তমান বাজারদর ও স্টক জানতে ক্যাটালগ অথবা প্রজেক্ট বান্ডেল থেকে পণ্য যোগ করুন।',
      lineItemSingular: 'টি আইটেম',
      lineItemPlural: 'টি আইটেম',
      selectedWord: 'নির্বাচিত',
      clearAll: 'সব মুছুন',
      clearAllConfirm: 'মুছতে আবার ট্যাপ করুন',
      sizeSpecLabel: 'সাইজ / স্পেক',
      sizeLabel: 'সাইজ',
      thicknessLabel: 'পুরুত্ব',
      unitLabel: 'একক',
      standardAny: 'স্ট্যান্ডার্ড / যেকোনো',
      addAnotherVariant: '+ অন্য রং / সাইজ যোগ করুন',
      variantLabel: 'রং / স্পেক',
      removeItem: 'মুছুন',
      qtyInputAria: 'পরিমাণ',
      decreaseQtyAria: 'পরিমাণ কমান',
      increaseQtyAria: 'পরিমাণ বাড়ান',
      closeDrawerAria: 'কোটেশন লিস্ট বন্ধ করুন',
      openingWhatsAppToast: 'আপনার কোটেশন নিয়ে হোয়াটসঅ্যাপ খোলা হচ্ছে...',
      openingEmailToast: 'ইমেইল ড্রাফট খোলা হচ্ছে...',
      copiedToast: 'কোটেশন ক্লিপবোর্ডে কপি হয়েছে।',
      emptyActionToast: 'প্রথমে কোটেশন লিস্টে অন্তত একটি পণ্য যোগ করুন।',
      addDetailsToggle: 'অতিরিক্ত তথ্য যোগ করুন (ঐচ্ছিক)',
      clearSavedInfo: 'সংরক্ষিত তথ্য মুছুন',
      savedInfoClearedToast: 'সংরক্ষিত তথ্য মুছে ফেলা হয়েছে।',
      companyPlaceholder: 'আপনার নাম / প্রতিষ্ঠানের নাম (ঐচ্ছিক)',
      phonePlaceholder: 'আপনার ফোন নম্বর (ঐচ্ছিক)',
      projectRefPlaceholder: 'প্রজেক্ট / সাইট রেফারেন্স (ঐচ্ছিক)',
      notesPlaceholder: 'অতিরিক্ত নোট (যেমন: পিকআপের সময় বা নির্দিষ্ট গেজ)',
      sendWhatsApp: 'হোয়াটসঅ্যাপে কোটেশন পাঠান',
      copyMessage: 'মেসেজ কপি করুন',
      emailQuote: 'ইমেইলে কোটেশন পাঠান',
      printInquirySheet: 'প্রিন্ট / PDF সংরক্ষণ',
      replyRatesNote: 'আমরা হোয়াটসঅ্যাপে বর্তমান দর জানিয়ে দেব।',
      unlistedItemTag: 'তালিকায় আর নেই, হোয়াটসঅ্যাপে নিশ্চিত করব',
      saveThisQuote: 'এই কোটেশন সংরক্ষণ করুন',
      saveLabelPlaceholder: 'কোটেশনের নাম (যেমন: গুলশান সাইট)',
      saveBtn: 'সংরক্ষণ',
      cancelBtn: 'বাতিল',
      savedQuotesToggle: 'সংরক্ষিত কোটেশন',
      savedOnDeviceNote: 'শুধুমাত্র এই ডিভাইসে সংরক্ষিত।',
      noSavedQuotes: 'এখনো কোনো সংরক্ষিত কোটেশন নেই।',
      sentTag: 'পাঠানো',
      reorderBtn: 'পুনরায় অর্ডার',
      renameBtn: 'নাম বদলান',
      deleteBtn: 'মুছুন',
      tapAgainConfirm: 'নিশ্চিত করতে আবার ট্যাপ করুন',
      replaceOrAddPrompt: 'বর্তমান তালিকা বদলাবেন নাকি এতে যোগ করবেন?',
      replaceListBtn: 'বদলান',
      addToListBtn: 'তালিকায় যোগ করুন',
      clearAllSavedBtn: 'সব সংরক্ষিত কোটেশন মুছুন',
      quoteSavedToast: 'কোটেশন এই ডিভাইসে সংরক্ষিত হয়েছে।',
      quoteDuplicateToast: 'এই কোটেশনটি ইতিমধ্যে সংরক্ষিত আছে।',
      quoteLimitEvictedToast: 'কোটেশন সংরক্ষিত হয়েছে। সবচেয়ে পুরোনোটি মুছে ফেলা হয়েছে (সর্বোচ্চ ১০টি)।',
      quoteLoadedToast: 'সংরক্ষিত কোটেশন লোড হয়েছে।',
      quoteMergedToast: 'সংরক্ষিত কোটেশনের পণ্য বর্তমান তালিকায় যুক্ত হয়েছে।',
      quoteRenamedToast: 'সংরক্ষিত কোটেশনের নাম পরিবর্তন হয়েছে।',
      quoteDeletedToast: 'সংরক্ষিত কোটেশন মুছে ফেলা হয়েছে।',
      savedQuotesClearedToast: 'সব সংরক্ষিত কোটেশন মুছে ফেলা হয়েছে।',
    },
    inquirySheet: {
      previewTitle: 'প্রিন্টযোগ্য কোটেশন শিট',
      printOrPdfBtn: 'প্রিন্ট / PDF সংরক্ষণ করুন',
      closeBtn: 'বন্ধ করুন',
      docTitle: 'কোটেশন তালিকা',
      refLabel: 'রেফারেন্স নং',
      dateLabel: 'তারিখ',
      clientLabel: 'গ্রাহক / প্রতিষ্ঠান:',
      phoneLabel: 'ফোন:',
      projectLabel: 'প্রজেক্ট / সাইট:',
      colSl: 'নং',
      colProduct: 'পণ্য',
      colBrand: 'ব্র্যান্ড',
      colSpec: 'সাইজ / স্পেক',
      colQty: 'পরিমাণ',
      colUnit: 'একক',
      colNote: 'নোট',
      preparedByLabel: 'প্রস্তুতকারক (জনতা হার্ডওয়্যার স্টোর)',
      footerNote:
        'দর হোয়াটসঅ্যাপে নিশ্চিত করা হয়। +8801611522674',
      printFooterLine: 'দর হোয়াটসঅ্যাপে নিশ্চিত করা হয়। +8801611522674',
      printFallbackDownloadedToast:
        'প্রিন্টযোগ্য কোটেশন শিট ডাউনলোড হয়েছে। প্রিন্ট বা PDF করতে ফাইলটি খুলুন।',
    },
    footer: {
      eyebrow: 'কারওয়ান বাজার · ঢাকা',
      heading: 'দোকানে আসুন',
      shopSummary:
        'দোকান নং ৭১, কেবিবিএস সুপার মার্কেট, কারওয়ান বাজার, ঢাকা। অনলাইনে আমাদের স্টক ক্যাটালগ দেখুন, হোয়াটসঅ্যাপ বা ইমেইলে কোটেশন অনুরোধ পাঠান অথবা সরাসরি দোকানে আসুন।',
      addressLabel: 'দোকানের ঠিকানা',
      phoneLabel: 'কল / হোয়াটসঅ্যাপ',
      emailLabel: 'ইমেইল',
      hoursLabel: 'দোকান খোলার সময়',
      callCta: 'কল করুন',
      whatsappCta: 'হোয়াটসঅ্যাপ',
      directionsCta: 'দিকনির্দেশনা দেখুন',
      mapTitle: 'গুগল ম্যাপে জনতা হার্ডওয়্যার স্টোরের অবস্থান',
      loadMapCta: 'ম্যাপ লোড করুন',
      openInMapsCta: 'গুগল ম্যাপে দেখুন',
      openNowBadge: 'এখন খোলা',
      closedNowBadge: 'এখন বন্ধ',
      todayLabel: 'আজ',
      copyrightText: '© ২০২৬ জনতা হার্ডওয়্যার স্টোর',
      linksHeading: 'দ্রুত লিংক',
      linkCatalog: 'স্টক তালিকা',
      linkClients: 'ক্লায়েন্ট',
      linkTrade: 'ট্রেড এনকোয়ারি',
      linkVisit: 'দোকানে আসুন',
    },
    floating: {
      callLabel: 'কল',
      whatsappLabel: 'হোয়াটসঅ্যাপ',
      quoteLabel: 'কোটেশন',
      viewQuoteBar: 'কোটেশন দেখুন',
      backToTopAria: 'উপরে ফিরে যান',
      whatsappGreeting:
        'আসসালামু আলাইকুম, জনতা হার্ডওয়্যার স্টোর। আমি হার্ডওয়্যার পণ্য ও বর্তমান দর সম্পর্কে জানতে চাই।',
      whatsappAria: 'জনতা হার্ডওয়্যার স্টোরের সাথে হোয়াটসঅ্যাপে যোগাযোগ করুন',
    },
  },
};
