import type { CatalogItem } from './catalog';

const IMG_CYLINDER_LOCK =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Unbranded_Pin_Tumbler_Euro_cylinder_(cropped).jpg?width=600';
const IMG_HANDLE_LOCK =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Door_handle_designed_by_Jasper_Morrison.jpg?width=600';
const IMG_ARALDITE =
  'https://commons.wikimedia.org/wiki/Special:FilePath/FiveMinEpoxy.jpg?width=600';
const IMG_BOLT_CUTTER =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Bolt_Cutter_Bolzenschneider.jpg?width=600';
const IMG_CUTTING_DISC =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Trennscheibe_Vorn.png?width=600';
const IMG_CUP_BRUSH =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Wire_Brush_-_E_X_P_L_O_R_E_D_-_Flickr_-_Clint_Budd.jpg?width=600';
const IMG_CLAMP_VICE =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Medium-sized_bench_vise_(engineer%27s_vise,_metalworking_vise)_on_display_in_hardware_store,_without_lever.jpg?width=600';
const IMG_DOOR_CLOSER =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Door_closer_20170214.jpg?width=600';
const IMG_DRAWER_SLIDES =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Bottom_mounting_wheel_drawer_slide_rails_-_50_cm_-_B.jpg?width=600';
const IMG_FLAP_DISC =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Klingspor_SMT324_flap_disc_1.jpg?width=600';
const IMG_HAMMER =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Ball-peen_hammer_380mm.JPG?width=600';
const IMG_LADDER =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Step-ladder.JPG?width=600';
const IMG_PADLOCK =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Brass_padlock_with_key.jpg?width=600';
const IMG_PU_FOAM =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Spray_Polyurethane_Foam_Application.jpg?width=600';
const IMG_SILICONE_SEALANT =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Silicone-Sealant-1001U_43333-480x360_(4817475284).jpg?width=600';
const IMG_SPRAY_PAINT =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Spray_Paint_Can.png?width=600';
const IMG_MEASURING_TAPE =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Tape_measure.jpg?width=600';
const IMG_WOOD_SCREW =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Wood_screws.jpg?width=600';
const IMG_WELDING_HOLDER =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Arc_welding_electrodes_and_electrode_holder.triddle,_handle.jpg?width=600';
const IMG_WD40 =
  'https://commons.wikimedia.org/wiki/Special:FilePath/WD-40.jpg?width=600';
const IMG_ADJUSTABLE_WRENCH =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Adjustable_wrench_-_20_x_2.5_cm_-_A1.jpg?width=600';
const IMG_BAR_CLAMP =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Bar_clamp_1.jpg?width=600';

/**
 * Verified built-in Wikimedia Commons images keyed by normalised SL number.
 * Used as Tier 2 when a Google Sheet row has no custom Image URL (or if that URL fails).
 */
export const PRODUCT_IMAGES_BY_SL: Record<string, string> = {
  '01': IMG_CYLINDER_LOCK,
  '03': IMG_HANDLE_LOCK,
  '04': IMG_ARALDITE,
  '06': IMG_BOLT_CUTTER,
  '10': IMG_CUTTING_DISC,
  '11': IMG_CUTTING_DISC,
  '12': IMG_CUTTING_DISC,
  '13': IMG_CUTTING_DISC,
  '14': IMG_CUTTING_DISC,
  '15': IMG_CUTTING_DISC,
  '16': IMG_CUP_BRUSH,
  '17': IMG_CLAMP_VICE,
  '22': IMG_CYLINDER_LOCK,
  '24': IMG_DOOR_CLOSER,
  '28': IMG_HANDLE_LOCK,
  '29': IMG_HANDLE_LOCK,
  '30': IMG_HANDLE_LOCK,
  '33': IMG_DRAWER_SLIDES,
  '44': IMG_FLAP_DISC,
  '46': IMG_CYLINDER_LOCK,
  '49': IMG_HANDLE_LOCK,
  '56': IMG_HAMMER,
  '57': IMG_LADDER,
  '58': IMG_LADDER,
  '59': IMG_PADLOCK,
  '60': IMG_PADLOCK,
  '61': IMG_PADLOCK,
  '62': IMG_PADLOCK,
  '63': IMG_PADLOCK,
  '64': IMG_PADLOCK,
  '65': IMG_PADLOCK,
  '66': IMG_PADLOCK,
  '67': IMG_PU_FOAM,
  '70': IMG_SILICONE_SEALANT,
  '71': IMG_SPRAY_PAINT,
  '74': IMG_MEASURING_TAPE,
  '76': IMG_WOOD_SCREW,
  '82': IMG_WELDING_HOLDER,
  '83': IMG_WD40,
  '84': IMG_ADJUSTABLE_WRENCH,
  '85': IMG_BAR_CLAMP,
};

export function normalizeSlKey(rawCode?: string): string {
  const cleaned = (rawCode ?? '').trim().replace(/^#/, '').toUpperCase();
  if (!cleaned) return '';
  if (/^\d+$/.test(cleaned)) {
    return cleaned.length === 1 ? `0${cleaned}` : cleaned;
  }
  return cleaned;
}

export function normalizeProductNameKey(rawName?: string): string {
  return (rawName ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ');
}

const RAW_PRODUCT_IMAGE_BY_NAME: Array<[string, string]> = [
  ['Albion Door Cylinder Lock', IMG_CYLINDER_LOCK],
  ['Door Cylindrical Lock (All)', IMG_CYLINDER_LOCK],
  ['Guli Cylindrical Door Lock', IMG_CYLINDER_LOCK],
  ['Albion Handle Lock', IMG_HANDLE_LOCK],
  ['Door Handle Lock (Sigma)', IMG_HANDLE_LOCK],
  ['Door Handle Lock (Rasa)', IMG_HANDLE_LOCK],
  ['Door Handle Lock (All)', IMG_HANDLE_LOCK],
  ['Guli Handle Lock', IMG_HANDLE_LOCK],
  ['Araldite (Epoxy Adhesive)', IMG_ARALDITE],
  ['Boma Kata (Wire / Bolt Cutter)', IMG_BOLT_CUTTER],
  ['Cutting & Grinding Disc (Tata)', IMG_CUTTING_DISC],
  ['Cutting & Grinding Disc (Golden Tata)', IMG_CUTTING_DISC],
  ['Cutting & Grinding Disc (Gold Elephant)', IMG_CUTTING_DISC],
  ['Cutting & Grinding Disc (Star)', IMG_CUTTING_DISC],
  ['Cutting & Grinding Disc (Crocodile & Konka)', IMG_CUTTING_DISC],
  ['Cutting & Grinding Disc (Other & All)', IMG_CUTTING_DISC],
  ['Cup Brush (Wire Wheel)', IMG_CUP_BRUSH],
  ['Clamp Vice', IMG_CLAMP_VICE],
  ['Door Closer', IMG_DOOR_CLOSER],
  ['Drawer Slides / Channel', IMG_DRAWER_SLIDES],
  ['Flap Disc 4"', IMG_FLAP_DISC],
  ['Hammer (Ball Pein & Claw)', IMG_HAMMER],
  ['Ladder - Aluminium', IMG_LADDER],
  ['Ladder - Aluminum', IMG_LADDER],
  ['Ladder - Stainless Steel', IMG_LADDER],
  ['Padlock - Tri-Circle (Original)', IMG_PADLOCK],
  ['Padlock - Tri-Circle (Y)', IMG_PADLOCK],
  ['Padlock - Kiko', IMG_PADLOCK],
  ['Padlock - HMBR', IMG_PADLOCK],
  ['Padlock - Golden', IMG_PADLOCK],
  ['Padlock - Mobaj', IMG_PADLOCK],
  ['Padlock - Indian', IMG_PADLOCK],
  ['Padlock - Others / All', IMG_PADLOCK],
  ['PU Foam (Polyurethane Spray Foam)', IMG_PU_FOAM],
  ['Silicone Sealant', IMG_SILICONE_SEALANT],
  ['Spray Paint Colour', IMG_SPRAY_PAINT],
  ['Spray Paint Color', IMG_SPRAY_PAINT],
  ['Steel Measuring Tape', IMG_MEASURING_TAPE],
  ['Wood Screw', IMG_WOOD_SCREW],
  ['Welding Holder', IMG_WELDING_HOLDER],
  ['WD-40 Luboil (Lubricant Spray)', IMG_WD40],
  ['Adjustable Wrench', IMG_ADJUSTABLE_WRENCH],
  ['Flat Bar Clamp', IMG_BAR_CLAMP],
];

export const PRODUCT_IMAGES_BY_NAME: Record<string, string> = Object.fromEntries(
  RAW_PRODUCT_IMAGE_BY_NAME.map(([name, url]) => [normalizeProductNameKey(name), url]),
);

/**
 * Validates and trims a Google Sheet Image URL.
 * Accepts only http:// or https:// URLs without embedded whitespace.
 */
export function normalizeImageUrl(rawUrl?: string): string | undefined {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return undefined;
  if (!/^https?:\/\/\S+$/i.test(trimmed)) return undefined;
  return trimmed;
}

/**
 * Resolves a product's Tier 2 built-in verified photo by normalised SL code first,
 * then by normalised product name (handling spelling/punctuation variants gracefully).
 */
export function getBuiltInProductImage(
  item: Pick<CatalogItem, 'itemCode' | 'name'>,
): string | undefined {
  const slKey = normalizeSlKey(item.itemCode);
  if (slKey && PRODUCT_IMAGES_BY_SL[slKey]) {
    return PRODUCT_IMAGES_BY_SL[slKey];
  }

  const nameKey = normalizeProductNameKey(item.name);
  if (nameKey && PRODUCT_IMAGES_BY_NAME[nameKey]) {
    return PRODUCT_IMAGES_BY_NAME[nameKey];
  }

  return undefined;
}

/**
 * Returns the ordered list of photo URL candidates for a product:
 *   Tier 1: Validated Google Sheet Image URL (highest priority)
 *   Tier 2: Verified built-in Wikimedia Commons image map
 * When exhausted (or empty), the UI renders Tier 3 (minimal monochrome category SVG).
 */
export function getProductImageCandidates(
  item: Pick<CatalogItem, 'itemCode' | 'name' | 'imageUrl'>,
): string[] {
  const candidates: string[] = [];
  const sheetUrl = normalizeImageUrl(item.imageUrl);
  const builtInUrl = getBuiltInProductImage(item);

  if (sheetUrl) {
    candidates.push(sheetUrl);
  }
  if (builtInUrl && builtInUrl !== sheetUrl) {
    candidates.push(builtInUrl);
  }

  return candidates;
}
