/**
 * Clean Initial Seed Configuration
 */

export const seedStores = [
  { id: 'store_downtown', name: 'Downtown Flagship', code: 'DTN', address: 'Commercial Street, Bangalore', isMain: true, phone: '+91 9876543210' },
];

export const seedProducts = [];
export const seedCustomers = [];
export const seedSuppliers = [];
export const seedSales = [];
export const seedTransfers = [];
export const seedExpenses = [];
export const seedStaff = [];

export const seedSettings = {
  shopName: 'FootWear Hub',
  shopAddress: 'Commercial Street, Bangalore',
  shopPhone: '+91 9876543210',
  shopEmail: 'contact@footwearhub.com',
  gstNumber: 'GST29AAAAA0000A1Z5',
  taxRate: 12,
  currency: 'INR',
  lowStockDefault: 5,
  loyaltyPointsPer100: 1, // 1 pt per ₹100
  loyaltyPointValue: 1, // 1 pt = ₹1
  logo: null,
};
