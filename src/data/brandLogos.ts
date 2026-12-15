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
    scale: 1.5,
  },
  {
    name: 'Dr. Fixit',
    filterKey: 'Dr. Fixit',
    logo: '/brands/dr-fixit.jpg',
    scale: 0.94,
  },
  {
    name: 'Guli',
    filterKey: 'Guli',
    logo: '/brands/guli.png',
    scale: 1.7,
  },
  {
    name: 'Albion',
    filterKey: 'Albion',
    logo: '/brands/albion.jpg',
    scale: 1.35,
  },
  {
    name: 'Linde',
    filterKey: 'Linde',
    logo: '/brands/linde.png',
    scale: 0.94,
  },
  {
    name: 'Sprayway',
    filterKey: 'Sprayway',
    logo: '/brands/sprayway.png',
    scale: 0.88,
  },
  {
    name: 'Araldite',
    filterKey: 'Araldite',
    logo: '/brands/araldite.png',
    scale: 1.9,
  },
  {
    name: 'Tri-Circle',
    filterKey: 'Tri-Circle',
    logo: '/brands/tri-circle.jpg',
    scale: 1.3,
  },
  {
    name: 'WD-40',
    filterKey: 'WD-40',
    logo: '/brands/WD-40.jpeg',
    scale: 1.26,
  },
  {
    name: 'Yale',
    filterKey: 'Yale',
    logo: '/brands/yale.png',
    scale: 0.94,
  },
];
