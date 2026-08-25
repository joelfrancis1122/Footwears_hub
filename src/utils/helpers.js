/**
 * Utility functions for the FootWear Shop Management System
 */

/**
 * Generate a unique ID
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * Generate a SKU for a product
 */
export function generateSKU(brand, category, index) {
  const brandCode = (brand || 'XX').substring(0, 2).toUpperCase();
  const catCode = (category || 'XX').substring(0, 2).toUpperCase();
  const num = index || Math.floor(Math.random() * 9000) + 1000;
  return `${brandCode}-${catCode}-${num}`;
}

/**
 * Format currency (INR)
 */
export function formatCurrency(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format date
 */
export function formatDate(date, options = {}) {
  if (!date) return '';
  const d = new Date(date);
  const defaults = { year: 'numeric', month: 'short', day: 'numeric' };
  return d.toLocaleDateString('en-IN', { ...defaults, ...options });
}

/**
 * Format date and time
 */
export function formatDateTime(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Get time ago string
 */
export function timeAgo(date) {
  if (!date) return '';
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'week', seconds: 604800 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 },
  ];
  for (const interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);
    if (count > 0) return `${count} ${interval.label}${count > 1 ? 's' : ''} ago`;
  }
  return 'Just now';
}

/**
 * Stock status helper
 */
export function getStockStatus(quantity, threshold = 10) {
  if (quantity <= 0) return { label: 'Out of Stock', color: 'danger' };
  if (quantity <= threshold) return { label: 'Low Stock', color: 'warning' };
  return { label: 'In Stock', color: 'success' };
}

export function getProductStockStatus(product, settings) {
  const sizes = getProductSizes(product);
  if (sizes.length === 0) {
    return { label: 'Out of Stock', color: 'danger' };
  }

  const threshold = product.lowStockThreshold !== undefined && product.lowStockThreshold !== ''
    ? parseInt(product.lowStockThreshold, 10)
    : (settings?.lowStockDefault || 5);

  let hasOOS = false;
  let totalStock = 0;

  for (const sz of sizes) {
    const qty = product.sizes?.[sz] || 0;
    totalStock += qty;
    if (qty <= 0) {
      hasOOS = true;
    }
  }

  if (hasOOS) return { label: 'Out of Stock', color: 'danger' };
  if (totalStock <= threshold) return { label: 'Low Stock', color: 'warning' };
  return { label: 'In Stock', color: 'success' };
}


/**
 * Size sorting helper — sorts sizes properly:
 * Kids sizes (ending in K) come first, then regular numbers, then half sizes after their whole number.
 */
export function sizeSort(a, b) {
  const sa = String(a);
  const sb = String(b);
  const aIsKid = sa.endsWith('K');
  const bIsKid = sb.endsWith('K');
  if (aIsKid && !bIsKid) return -1;
  if (!aIsKid && bIsKid) return 1;
  const aNum = parseFloat(sa);
  const bNum = parseFloat(sb);
  return aNum - bNum;
}

/**
 * Get the list of sizes a product is manufactured in.
 * Returns product.availableSizes if set, otherwise falls back
 * to the keys of product.sizes that have ever had stock, or global SHOE_SIZES.
 */
export function getProductSizes(product) {
  if (product?.availableSizes && product.availableSizes.length > 0) {
    return [...product.availableSizes].sort(sizeSort);
  }
  // Fallback: use keys from sizes object (any size that was ever stocked)
  if (product?.sizes && Object.keys(product.sizes).length > 0) {
    return Object.keys(product.sizes).sort(sizeSort);
  }
  return SHOE_SIZES;
}

/**
 * Per-size stock status for individual size cells.
 * Returns a status object for a single size's stock quantity.
 */
export function getSizeStockStatus(quantity) {
  if (quantity <= 0) return { label: 'OOS', color: 'danger' };
  if (quantity <= 2) return { label: 'Low', color: 'warning' };
  return { label: 'OK', color: 'success' };
}

/**
 * Customer Loyalty Tier system
 * Tiers: Bronze -> Silver -> Gold -> Platinum
 */
export const LOYALTY_TIERS = {
  BRONZE: { name: 'Bronze', minSpend: 0, multiplier: 1, color: 'default', discountPercent: 0 },
  SILVER: { name: 'Silver', minSpend: 5000, multiplier: 1.25, color: 'info', discountPercent: 2 },
  GOLD: { name: 'Gold', minSpend: 15000, multiplier: 1.5, color: 'warning', discountPercent: 5 },
  PLATINUM: { name: 'Platinum', minSpend: 30000, multiplier: 2, color: 'primary', discountPercent: 10 },
};

export function getCustomerLoyaltyTier(totalSpend = 0) {
  if (totalSpend >= LOYALTY_TIERS.PLATINUM.minSpend) return LOYALTY_TIERS.PLATINUM;
  if (totalSpend >= LOYALTY_TIERS.GOLD.minSpend) return LOYALTY_TIERS.GOLD;
  if (totalSpend >= LOYALTY_TIERS.SILVER.minSpend) return LOYALTY_TIERS.SILVER;
  return LOYALTY_TIERS.BRONZE;
}

/**
 * Calculate earned points based on sale total & tier
 * E.g., ₹100 spent = 1 base point * tier multiplier
 */
export function calculateEarnedPoints(amount, tierMultiplier = 1) {
  return Math.floor((amount / 100) * tierMultiplier);
}

/**
 * Default Stores / Branches
 */
export const DEFAULT_STORES = [
  { id: 'store_downtown', name: 'Downtown Flagship', code: 'DTN', address: '42, Commercial St, Bangalore', isMain: true },
  { id: 'store_mall', name: 'Mall Galleria Outlet', code: 'GAL', address: 'Phoenix Marketcity, Whitefield', isMain: false },
  { id: 'store_express', name: 'Airport Express Hub', code: 'AIR', address: 'T2 Departures, KIA Airport', isMain: false },
];

/**
 * Categories, Sizes, Genders, Enums
 */
export const MENS_CATEGORIES = [
  'Back Straps',
  'Crocs',
  'Formal Shoes',
  'Heels',
  'Kolhapuris',
  'Loafers',
  'Ortho',
  'PU Models',
  'PU Shoes',
  'Rubber Shoes',
  'Safety Shoes',
  'School Sandals',
  'School Shoes',
  'Sliders',
  'Slippers',
  'Sports Shoes',
  'Trendy PU',
  'V Straps',
  'Working Models',
  'Other',
];

export const WOMENS_CATEGORIES = [
  'Back Straps',
  'CK10 Models',
  'Crocs',
  'Fancy Cut',
  'Flat Heel PU',
  'Formal Black',
  'High Heel PU',
  'MCR',
  'Mid Heel PU',
  'Normal Heel PU',
  'Ortho',
  'PU Slides',
  'Rubber Slides',
  'School Sandals',
  'School Shoes',
  'Shoes',
  'Slippers',
  'V Straps',
  'Working Models',
  'Other',
];

export const CATEGORIES = Array.from(new Set([...MENS_CATEGORIES, ...WOMENS_CATEGORIES])).sort();

export function getCategoriesByGender(gender) {
  if (gender === 'Men') return MENS_CATEGORIES;
  if (gender === 'Women') return WOMENS_CATEGORIES;
  return CATEGORIES;
}
export const GENDERS = ['Men', 'Women', 'Unisex', 'Kids'];

// Size groups for the size selector UI
export const KIDS_SIZES = ['1K', '2K', '3K', '4K', '5K', '6K', '7K', '8K', '9K', '10K', '11K', '12K', '13K'];
export const REGULAR_SIZES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];
export const HALF_SIZES = ['3.5', '4.5', '5.5', '6.5', '7.5', '8.5', '9.5', '10.5', '11.5'];
export const SHOE_SIZES = [...KIDS_SIZES, ...REGULAR_SIZES, ...HALF_SIZES].sort(sizeSort);

// Size group definitions for tabbed UI
export const SIZE_GROUPS = [
  { key: 'kids', label: 'Kids', sizes: KIDS_SIZES },
  { key: 'regular', label: 'Regular', sizes: REGULAR_SIZES },
  { key: 'half', label: 'Half Sizes', sizes: HALF_SIZES },
];
export const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Credit'];

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Salary',
  'Electricity',
  'Marketing',
  'Maintenance',
  'Supplies',
  'Transport',
  'Tax',
  'Other',
];
