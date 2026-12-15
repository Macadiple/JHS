// Featured brand logos displayed in the clickable "Featured Brands" marquee strip.
// To add a new brand later on GitHub:
//   1. Upload the logo image into public/brands/ (e.g. public/brands/yale.png)
//   2. Add one entry below with `filterKey` matching the brand name in the Stock Catalogue.
//   3. Optionally set `scale` (defaults to 1) to optically balance padded or wide/narrow logos.

export interface BrandLogoItem {
  name: string; // Display name & alt text (e.g. "Fevicol")
  filterKey: string; // Exact brand name matching the Stock Catalogue filter (e.g. "Fevicol", "Dr. Fixit", "Guli", "Albion")
  logo: string; // Path in public/brands/ (e.g. "/brands/fevicol.jpg")
  scale?: number; // Optional optical scale multiplier (defaults to 1)
}

export const FEATURED_BRAND_LOGOS: BrandLogoItem[] = [
  {
    name: 'Fevicol',
    filterKey: 'Fevicol',
    logo: '/brands/fevicol.jpg',
    scale: 1.45,
  },
  {
    name: 'Dr. Fixit',
    filterKey: 'Dr. Fixit',
    logo: '/brands/dr-fixit.jpg',
    scale: 0.92,
  },
  {
    name: 'Guli',
    filterKey: 'Guli',
    logo: '/brands/guli.png',
    scale: 1.65,
  },
  {
    name: 'Albion',
    filterKey: 'Albion',
    logo: '/brands/albion.jpg',
    scale: 1.32,
  },
  {
    name: 'Linde',
    filterKey: 'Linde',
    logo: '/brands/linde.png',
    scale: 0.92,
  },
  {
    name: 'Araldite',
    filterKey: 'Araldite',
    logo: '/brands/araldite.png',
    scale: 1.85,
  },
  {
    name: 'Sprayway',
    filterKey: 'Sprayway',
    logo: '/brands/sprayway.jpg',
    scale: 0.86,
  },
  {
    name: 'Tri-Circle',
    filterKey: 'Tri-Circle',
    logo: '/brands/tri-circle.jpg',
    scale: 1.28,
  },
  {
    name: 'WD-40',
    filterKey: 'WD-40',
    logo: '/brands/wd-40.jpg',
    scale: 1.24,
  },
];
