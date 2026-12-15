// Featured brand logos displayed in the clickable "Brands We Stock" marquee strip.
// To add a new brand later on GitHub:
//   1. Upload the logo image into public/brands/ (e.g. public/brands/yale.png)
//   2. Add one entry below with `filterKey` matching the brand name in the Stock Catalogue.

export interface BrandLogoItem {
  name: string; // Display name & alt text (e.g. "Fevicol")
  filterKey: string; // Exact brand name matching the Stock Catalogue filter (e.g. "Fevicol", "Dr. Fixit", "Guli", "Albion")
  logo: string; // Path in public/brands/ (e.g. "/brands/fevicol.jpg")
}

export const FEATURED_BRAND_LOGOS: BrandLogoItem[] = [
  {
    name: 'Fevicol',
    filterKey: 'Fevicol',
    logo: '/brands/fevicol.jpg',
  },
  {
    name: 'Dr. Fixit',
    filterKey: 'Dr. Fixit',
    logo: '/brands/dr-fixit.jpg',
  },
  {
    name: 'Guli',
    filterKey: 'Guli',
    logo: '/brands/guli.png',
  },
  {
    name: 'Albion',
    filterKey: 'Albion',
    logo: '/brands/albion.jpg',
  },
  {
    name: 'Linde',
    filterKey: 'Linde',
    logo: '/brands/linde.png',
  },
];
