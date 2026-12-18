import { STORE_INFO } from '../config/store';

export type CategoryName =
  | 'Locks, Latches & Security Hardware'
  | 'Door, Window & Furniture Fittings'
  | 'Adhesives, Sealants, Waterproofing & Finishes'
  | 'Cutting, Grinding & Abrasives'
  | 'Nails, Screws & Wire'
  | 'Hand Tools, Welding, Ladders & Plumbing/Misc';

export type UnitOption =
  | 'Piece'
  | 'Box'
  | 'Kg'
  | 'Pack'
  | 'Tin'
  | 'Roll'
  | 'Pair'
  | 'Tube'
  | 'Can'
  | 'Bottle'
  | 'Sheet'
  | 'Set'
  | 'Jar'
  | 'Carton';

export const STANDARD_UNITS: UnitOption[] = [
  'Piece',
  'Box',
  'Kg',
  'Pack',
  'Tin',
  'Roll',
  'Pair',
  'Tube',
  'Can',
  'Bottle',
  'Sheet',
  'Set',
  'Jar',
  'Carton',
];

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Call to Confirm';

export type ProductBadge = 'new' | 'popular';

export interface CatalogItem {
  id: string;
  itemCode: string;
  name: string;
  brand: string;
  category: CategoryName;
  defaultUnit: UnitOption;
  stockStatus: StockStatus;
  isOutOfStock: boolean;
  note?: string;
  /** Optional local static product image path under /products/ (public/products/) */
  image?: string;
  imageUrl?: string;
  /** Optional separate overview/group image URL from Google Sheet */
  overviewImage?: string;
  /** Optional search keywords (English, Bangla, Banglish, abbreviations) */
  keywords?: string[];
  /** Optional related product refs (IDs, SL numbers, or exact names) from Google Sheet */
  related?: string[];
  /** Optional merchandising badge ("new" or "popular") from Google Sheet */
  badge?: ProductBadge;
  parentProduct?: string;
  material?: string;
  materialOptions?: string[];
  sizeSpecOptions?: string[];
  availableSizes?: string[];
  availableThicknesses?: string[];
  colour?: string;
  colourOptions?: string[];
  /** Internal reference only — never render fixed prices in customer-facing UI */
  price?: number | null;
  currentStock?: number | null;
  reorderLevel?: number | null;
  /** Internal Warehouse ledger reference only — never render in customer-facing UI */
  ledgerPage?: string;
}

export interface ProductVariant {
  id: string;
  itemId: string;
  slNo: string;
  name: string;
  brand: string;
  material?: string;
  sizeSpecOptions?: string[];
  availableSizes?: string[];
  availableThicknesses?: string[];
  colour?: string;
  label: string;
  defaultUnit: UnitOption;
  price: number | null;
  currentStock: number | null;
  stockStatus: StockStatus;
  isOutOfStock: boolean;
  image?: string;
  imageUrl?: string;
  keywords?: string[];
  related?: string[];
  badge?: ProductBadge;
  note?: string;
}

export interface GroupedCatalogProduct {
  groupId: string;
  name: string;
  brand: string;
  category: CategoryName;
  defaultUnit: UnitOption;
  note?: string;
  image?: string;
  imageUrl?: string;
  /** Separate overview/group image shown by default (enables Reset / All toggle) */
  overviewImage?: string;
  availableSizes?: string[];
  availableThicknesses?: string[];
  keywords?: string[];
  related?: string[];
  badge?: ProductBadge;
  hasPopularBadge?: boolean;
  variants: ProductVariant[];
  hasMultipleMaterials: boolean;
  hasMultipleColours: boolean;
  hasRedundantColours: boolean;
  /** True when a multi-variant group's variants were narrowed to a specific active brand filter */
  isBrandScoped?: boolean;
}

export interface CategoryDefinition {
  name: CategoryName;
  shortLabel: string;
  code: string;
  description: string;
  keywords: string[];
}

export interface ProjectBundle {
  id: string;
  code: string;
  title: string;
  summary: string;
  /** Ordered exact-name candidate lists (case-insensitive) for each item slot in the bundle */
  itemNames: ReadonlyArray<readonly string[]>;
}

export interface VerifiedClient {
  id: string;
  index: string;
  name: string;
  legalName: string;
  sector: string;
  monogram: string;
  logo: string;
  compactLogo?: boolean;
}

export { STORE_INFO };

export const PRIORITY_BRANDS = ['Guli', 'Yale', 'Albion'] as const;

export const FEATURED_BRANDS = [
  'All Brands',
  'Guli',
  'Yale',
  'Albion',
  'Fevicol',
  'Dr. Fixit',
  'Tata',
  'Tri-Circle',
  'Araldite',
  'WD-40',
  'Sigma',
  'Rasa',
] as const;

export type BrandFilter = string;

export const VERIFIED_CLIENTS: VerifiedClient[] = [
  {
    id: 'urban-developers',
    index: '01',
    name: 'Urban Developers',
    legalName: 'Urban Design & Development Ltd.',
    sector: 'Real Estate & Construction',
    monogram: 'UD',
    logo: '/logos/urban.png',
  },
  {
    id: 'concord',
    index: '02',
    name: 'Concord',
    legalName: 'Concord Group',
    sector: 'Real Estate & Infrastructure',
    monogram: 'CG',
    logo: '/logos/concord.png',
  },
  {
    id: 'sel',
    index: '03',
    name: 'SEL',
    legalName: 'Structural Engineers Ltd.',
    sector: 'Structural Engineers Ltd. / Real Estate',
    monogram: 'SEL',
    logo: '/logos/sel.png',
  },
  {
    id: 'popular-diagnostics',
    index: '04',
    name: 'Popular Diagnostics',
    legalName: 'Popular Diagnostic Centre Ltd.',
    sector: 'Healthcare & Diagnostics',
    monogram: 'PD',
    logo: '/logos/popular.png',
  },
  {
    id: 'square-group',
    index: '05',
    name: 'Square Group',
    legalName: 'Square Group',
    sector: 'Pharmaceuticals & Healthcare',
    monogram: 'SQ',
    logo: '/logos/square_banner.jpg',
  },
  {
    id: 'assurance-developments',
    index: '06',
    name: 'Assurance Developments',
    legalName: 'Assurance Developments Ltd.',
    sector: 'Real Estate & Construction',
    monogram: 'AD',
    logo: '/logos/assurance.png',
    compactLogo: true,
  },
  {
    id: 'asset-developments',
    index: '07',
    name: 'Asset Developments',
    legalName: 'Asset Developments & Holdings Ltd.',
    sector: 'Real Estate & Construction',
    monogram: 'AS',
    logo: '/logos/asset.png',
  },
];

export const CATEGORIES: CategoryDefinition[] = [
  {
    name: 'Locks, Latches & Security Hardware',
    shortLabel: 'Locks & Security',
    code: '01',
    description:
      'Cylinder locks, lever sets, handle locks, dead bolts, rim night locks, glass locks, and padlocks from Albion, Guli, Sigma, Rasa, and Tri-Circle.',
    keywords: ['tala', 'taala', 'তালা', 'lock', 'padlock', 'dorja', 'দরজা', 'hatol', 'হাতল', 'bolt', 'বল্টু', 'latch', 'security'],
  },
  {
    name: 'Door, Window & Furniture Fittings',
    shortLabel: 'Door & Furniture Fittings',
    code: '02',
    description:
      'Stainless steel and brass hinges, Albion & Uberarch concealed hinges, door closers, tower bolts, magnetic holders, drawer slides, and crystal handles.',
    keywords: ['kobja', 'kabja', 'কব্জা', 'hinge', 'ss hinge', 'ss hinges', 'hatol', 'হাতল', 'handle', 'dorja', 'দরজা', 'chitkini', 'ছিটকিনি', 'boltu', 'বল্টু', 'tower bolt', 'channel', 'drawer'],
  },
  {
    name: 'Adhesives, Sealants, Waterproofing & Finishes',
    shortLabel: 'Adhesives & Waterproofing',
    code: '03',
    description:
      'Fevicol wood and synthetic adhesives, Dr. Fixit waterproofing compounds, Araldite epoxy, PU foam, silicone sealants, furniture polishes, and WD-40.',
    keywords: ['atha', 'আঠা', 'glue', 'gum', 'adhesive', 'waterproof', 'ওয়াটারপ্রুফ', 'sealant', 'silicone', 'putty', 'polish'],
  },
  {
    name: 'Cutting, Grinding & Abrasives',
    shortLabel: 'Cutting & Abrasives',
    code: '04',
    description:
      'Tata, Golden Tata, Gold Elephant, Star, and Crocodile cutting & grinding discs, 4" flap and foam discs, wire brushes, sharpening stones, and sandpaper.',
    keywords: ['cutting disc', 'কাটিং ডিস্ক', 'ডিস্ক', 'disc', 'disk', 'grinding', 'flap', 'sandpaper', 'brush', 'abrasive', 'chaka'],
  },
  {
    name: 'Nails, Screws & Wire',
    shortLabel: 'Nails, Screws & Wire',
    code: '05',
    description:
      'China Star wire nails, concrete wire nails, roofing nails and screws, wood screws, and 16 & 14 gauge GI binding wire.',
    keywords: ['perek', 'পেরেক', 'nail', 'screw', 'স্ক্রু', 'tar', 'তার', 'gi wire', 'binding wire', 'boltu', 'বল্টু'],
  },
  {
    name: 'Hand Tools, Welding, Ladders & Plumbing/Misc',
    shortLabel: 'Hand Tools & Ladders',
    code: '06',
    description:
      'Wire & bolt cutters, clamp vices, hammers, aluminium & stainless steel ladders, measuring tapes, welding holders, shovels, and adjustable wrenches.',
    keywords: ['haturi', 'হাতুড়ি', 'hammer', 'moi', 'মই', 'ladder', 'wrench', 'clamp', 'welding', 'tape', 'shovel', 'cutter'],
  },
];

export const QUICK_SEARCH_CHIPS = [
  { label: 'Albion Locks', query: 'Albion' },
  { label: 'Fevicol', query: 'Fevicol' },
  { label: 'Cutting Discs', query: 'Cutting Disc' },
  { label: 'SS Hinges', query: 'SS Hinges' },
  { label: 'Dr. Fixit', query: 'Dr. Fixit' },
] as const;

interface RawCatalogSeed {
  itemCode: string;
  name: string;
  brand: string;
  category: CategoryName;
  defaultUnit: UnitOption;
  note?: string;
  image?: string;
}

const RAW_CATALOG_SEEDS: RawCatalogSeed[] = [
  // 1. Locks, Latches & Security Hardware (23 items)
  {
    itemCode: '01',
    name: 'Albion Door Cylinder Lock',
    brand: 'Albion',
    category: 'Locks, Latches & Security Hardware',
    defaultUnit: 'Piece',
    image: '/products/albion-cylindrical-lock.jpg',
  },
  { itemCode: '02', name: 'Albion Lever Set Lock', brand: 'Albion', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '03', name: 'Albion Handle Lock', brand: 'Albion', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '21', name: 'Centre Lock', brand: 'Standard', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '22', name: 'Door Cylindrical Lock (All)', brand: 'Assorted', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '23', name: 'Door Dead Bolt Lock (All)', brand: 'Assorted', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '28', name: 'Door Handle Lock (Sigma)', brand: 'Sigma', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '29', name: 'Door Handle Lock (Rasa)', brand: 'Rasa', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '30', name: 'Door Handle Lock (All)', brand: 'Assorted', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '33A', name: 'Drawer Lock', brand: 'Standard', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '46', name: 'Guli Cylindrical Door Lock', brand: 'Guli', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  {
    itemCode: '47',
    name: 'Guli Dead Bolt Lock',
    brand: 'Guli',
    category: 'Locks, Latches & Security Hardware',
    defaultUnit: 'Piece',
    image: '/products/guli-deadbolt-lock-default.jpg',
  },
  { itemCode: '48', name: 'Guli Rim Night Lock', brand: 'Guli', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '49', name: 'Guli Handle Lock', brand: 'Guli', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '50', name: 'Glass Lock', brand: 'Standard', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '59', name: 'Padlock - Tri-Circle (Original)', brand: 'Tri-Circle', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '60', name: 'Padlock - Tri-Circle (Y)', brand: 'Tri-Circle', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '61', name: 'Padlock - Kiko', brand: 'Kiko', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '62', name: 'Padlock - HMBR', brand: 'HMBR', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '63', name: 'Padlock - Golden', brand: 'Golden', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '64', name: 'Padlock - Mobaj', brand: 'Mobaj', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '65', name: 'Padlock - Indian', brand: 'Indian', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },
  { itemCode: '66', name: 'Padlock - Others / All', brand: 'Assorted', category: 'Locks, Latches & Security Hardware', defaultUnit: 'Piece' },

  // 2. Door, Window & Furniture Fittings (21 items)
  { itemCode: '07', name: 'Bed Joint', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '18', name: 'Concealed Hinges (Albion)', brand: 'Albion', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '19', name: 'Concealed Hinges (Uberarch)', brand: 'Uberarch', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '24', name: 'Door Closer', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '25', name: 'Door Chain with Bolt', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '26', name: 'Door Knocker with Bolt', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '27', name: 'Door Seal / Brush', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '31', name: 'Door Magnetic Holder', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '32', name: 'Door Bolt', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '33', name: 'Drawer Slides / Channel', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '51', name: 'Hinges 4" Stainless Steel (3mm)', brand: 'Stainless Steel', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '52', name: 'Hinges 4" Stainless Steel (4mm)', brand: 'Stainless Steel', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '53', name: 'Hinges 5" Stainless Steel', brand: 'Stainless Steel', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '54', name: 'Hinges (Brass)', brand: 'Brass', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Pair' },
  { itemCode: '55', name: 'Hinges 6\'-0" Long (Piano Hinge)', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '78', name: 'Tower Bolt (Stainless Steel)', brand: 'Stainless Steel', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '79', name: 'Tower Bolt (Salam)', brand: 'Salam', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '80', name: 'Tower Bolt (Brass)', brand: 'Brass', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '88', name: 'Crystal Glass Lift', brand: 'Crystal', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '89', name: 'Crystal Handle', brand: 'Crystal', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },
  { itemCode: '90', name: 'Vim Hook', brand: 'Standard', category: 'Door, Window & Furniture Fittings', defaultUnit: 'Piece' },

  // 3. Adhesives, Sealants, Waterproofing & Finishes (18 items)
  { itemCode: '04', name: 'Araldite (Epoxy Adhesive)', brand: 'Araldite', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Pack' },
  { itemCode: '05', name: 'Alkatra / M. Oil Rooftex', brand: 'Rooftex', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tin', note: 'Bitumen / roof waterproofing' },
  { itemCode: '34', name: 'Fevicol-SH Glue', brand: 'Fevicol', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tin', note: 'Wood adhesive' },
  { itemCode: '35', name: 'Fevicol SR-998 Solution', brand: 'Fevicol', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tin', note: 'Synthetic rubber adhesive' },
  { itemCode: '36', name: 'Fevicol Super Glue', brand: 'Fevicol', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Pack' },
  { itemCode: '37', name: 'Fevicol 1-K PUR', brand: 'Fevicol', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Bottle', note: 'Polyurethane adhesive' },
  { itemCode: '38', name: 'Fevicol M-Seal', brand: 'Fevicol', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Pack', note: 'Epoxy compound' },
  { itemCode: '38A', name: 'Fan Putty', brand: 'Standard', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Pack' },
  { itemCode: '39', name: 'Fevi Bond', brand: 'Fevicol', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tube' },
  { itemCode: '40', name: 'Dr. Fixit LW (Pidiproof LW+)', brand: 'Dr. Fixit', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tin', note: 'Integral waterproofing' },
  { itemCode: '41', name: 'Dr. Fixit Super Latex', brand: 'Dr. Fixit', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tin', note: 'SBR bonding & waterproofing' },
  { itemCode: '42', name: 'MR (Marine / Resin Adhesive)', brand: 'Standard', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tin' },
  { itemCode: '45', name: 'Furniture Polish (China & Korea)', brand: 'China & Korea', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tin' },
  { itemCode: '67', name: 'PU Foam (Polyurethane Spray Foam)', brand: 'Standard', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Can' },
  { itemCode: '70', name: 'Silicone Sealant', brand: 'Standard', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Tube' },
  { itemCode: '71', name: 'Spray Paint Colour', brand: 'Standard', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Can' },
  { itemCode: '72', name: 'Sprayway SS & Furniture Polish', brand: 'Sprayway', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Can' },
  { itemCode: '83', name: 'WD-40 Luboil (Lubricant Spray)', brand: 'WD-40', category: 'Adhesives, Sealants, Waterproofing & Finishes', defaultUnit: 'Can' },

  // 4. Cutting, Grinding & Abrasives (12 items)
  { itemCode: '10', name: 'Cutting & Grinding Disc (Tata)', brand: 'Tata', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '11', name: 'Cutting & Grinding Disc (Golden Tata)', brand: 'Golden Tata', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '12', name: 'Cutting & Grinding Disc (Gold Elephant)', brand: 'Gold Elephant', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '13', name: 'Cutting & Grinding Disc (Star)', brand: 'Star', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '14', name: 'Cutting & Grinding Disc (Crocodile & Konka)', brand: 'Crocodile & Konka', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '15', name: 'Cutting & Grinding Disc (Other & All)', brand: 'Assorted', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '16', name: 'Cup Brush (Wire Wheel)', brand: 'Standard', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '43', name: 'Foam Disc 4" Red', brand: 'Standard', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '44', name: 'Flap Disc 4"', brand: 'Standard', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '73', name: 'Steel Wire Brush', brand: 'Standard', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '75', name: '8" Sharpening Stone', brand: 'Standard', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Piece' },
  { itemCode: '81', name: 'Waterproof Abrasive Paper (Sandpaper)', brand: 'Standard', category: 'Cutting, Grinding & Abrasives', defaultUnit: 'Sheet' },

  // 5. Nails, Screws & Wire (6 items)
  { itemCode: '09', name: 'China Star Wire Nail', brand: 'China Star', category: 'Nails, Screws & Wire', defaultUnit: 'Kg' },
  { itemCode: '20', name: 'Concrete Wire Nail', brand: 'Standard', category: 'Nails, Screws & Wire', defaultUnit: 'Kg' },
  { itemCode: '68', name: 'Roofing Nail', brand: 'Standard', category: 'Nails, Screws & Wire', defaultUnit: 'Kg' },
  { itemCode: '69', name: 'Roofing Screw', brand: 'Standard', category: 'Nails, Screws & Wire', defaultUnit: 'Box' },
  { itemCode: '76', name: 'Wood Screw', brand: 'Standard', category: 'Nails, Screws & Wire', defaultUnit: 'Box' },
  { itemCode: '86', name: 'GI Wire (16 & 14 Gauge)', brand: 'Standard', category: 'Nails, Screws & Wire', defaultUnit: 'Kg' },

  // 6. Hand Tools, Welding, Ladders & Plumbing/Misc (13 items)
  { itemCode: '06', name: 'Boma Kata (Wire / Bolt Cutter)', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '08', name: 'Bucket', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '17', name: 'Clamp Vice', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '56', name: 'Hammer (Ball Pein & Claw)', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '56A', name: 'Osel', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '57', name: 'Ladder - Aluminium', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '58', name: 'Ladder - Stainless Steel', brand: 'Stainless Steel', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '74', name: 'Steel Measuring Tape', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '77', name: 'Shovel - Steel', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '82', name: 'Welding Holder', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '84', name: 'Adjustable Wrench', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '85', name: 'Flat Bar Clamp', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
  { itemCode: '87', name: 'Red Cock / GI Wire', brand: 'Standard', category: 'Hand Tools, Welding, Ladders & Plumbing/Misc', defaultUnit: 'Piece' },
];

export const CATALOG_ITEMS: CatalogItem[] = RAW_CATALOG_SEEDS.map((seed, index) => ({
  id: `item-${String(index + 1).padStart(2, '0')}`,
  stockStatus: 'In Stock',
  isOutOfStock: false,
  ...seed,
}));

export const CATALOG_BY_ID: Record<string, CatalogItem> = Object.fromEntries(
  CATALOG_ITEMS.map((item) => [item.id, item]),
);

function normalizeBundleProductName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Resolves a project bundle's items against the active catalogue strictly by exact
 * Product Name (case-insensitive) — never by SL No, so Google Sheet sorts or
 * renumbering can never scramble bundle contents. Missing items are skipped cleanly.
 */
export function resolveProjectBundleItems(
  bundle: ProjectBundle,
  items: readonly CatalogItem[],
): CatalogItem[] {
  const byExactName = new Map<string, CatalogItem>();
  for (const item of items) {
    const key = normalizeBundleProductName(item.name);
    if (key && !byExactName.has(key)) {
      byExactName.set(key, item);
    }
  }

  const resolved: CatalogItem[] = [];
  const seenIds = new Set<string>();

  for (const candidates of bundle.itemNames) {
    let matched: CatalogItem | undefined;
    for (const candidate of candidates) {
      const found = byExactName.get(normalizeBundleProductName(candidate));
      if (found) {
        matched = found;
        break;
      }
    }
    if (matched && !seenIds.has(matched.id)) {
      seenIds.add(matched.id);
      resolved.push(matched);
    }
  }

  return resolved;
}

export const PROJECT_BUNDLES: ProjectBundle[] = [
  {
    id: 'bundle-door-fitout',
    code: 'Bundle 01',
    title: 'Door Installation Kit',
    summary:
      'Cylinder lock, 4" stainless steel hinges, door closer, stainless steel tower bolt, and magnetic holder for complete door fitting.',
    itemNames: [
      ['Albion Door Cylinder Lock', 'Door Cylindrical Lock (All)'],
      ['Door Hinges (Stainless Steel)', 'Hinges 4" Stainless Steel (3mm)'],
      ['Door Closer'],
      ['Tower Bolt (Stainless Steel)'],
      ['Door Magnetic Holder'],
    ],
  },
  {
    id: 'bundle-woodwork-cabinet',
    code: 'Bundle 02',
    title: 'Woodwork & Cabinet Kit',
    summary:
      'Fevicol-SH wood adhesive, Albion concealed hinges, drawer channels, wood screws, and drawer lock for cabinetry and joinery.',
    itemNames: [
      ['Fevicol-SH Glue'],
      ['Concealed Hinges (Albion)', 'Concealed Hinges (Uberarch)'],
      ['Drawer Slides / Channel', 'Drawer Channel / Slide'],
      ['Wood Screw', 'Wood Screws'],
      ['Drawer Lock'],
    ],
  },
  {
    id: 'bundle-metalwork-site',
    code: 'Bundle 03',
    title: 'Metalwork & Fabrication Kit',
    summary:
      'Tata cutting & grinding discs, 4" flap disc, welding holder, steel wire brush, and WD-40 spray for workshop and site fabrication.',
    itemNames: [
      ['Cutting & Grinding Disc (Tata)'],
      ['Flap Disc 4"', 'Flap Disc'],
      ['Welding Holder'],
      ['Steel Wire Brush'],
      ['WD-40 Luboil (Lubricant Spray)', 'WD-40'],
    ],
  },
];

export const SAMPLE_BULK_LIST = [
  'Albion Door Cylinder Lock x10',
  'Hinges 4" Stainless Steel (3mm) x20',
  'Fevicol-SH Glue x5',
  'Tata cutting disc x50',
  'Dr. Fixit LW x4',
].join('\n');

/**
 * Returns selectable Size / Spec options strictly from Google Sheet data
 * (`Size / Spec`, `Material / Spec`, or matching `Parent Product` rows).
 * Returns an empty array when no spec values exist in the sheet — never
 * invents fallback labels like "Standard", "Medium", or "Heavy Duty".
 */
export function getSizeSpecPresets(
  item: CatalogItem,
  group?: GroupedCatalogProduct | null,
): string[] {
  const collected: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (raw?: string) => {
    const cleaned = (raw ?? '').trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      collected.push(cleaned);
    }
  };

  if (item.sizeSpecOptions && item.sizeSpecOptions.length > 0) {
    item.sizeSpecOptions.forEach(pushUnique);
  }

  if (group && group.variants.length > 0) {
    group.variants.forEach((v) => pushUnique(v.material));
  }

  if (item.materialOptions && item.materialOptions.length > 0) {
    item.materialOptions.forEach(pushUnique);
  } else {
    pushUnique(item.material);
  }

  return collected;
}


