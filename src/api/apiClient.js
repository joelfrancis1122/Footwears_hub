/**
 * API Client connecting the React Frontend directly to your Local PC MongoDB Server
 * Endpoint: http://localhost:5000/api (or relative /api)
 */

const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000/api'
  : '/api';

async function request(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP error ${res.status}`);
    }

    return await res.json();
  } catch (err) {
    // Return null on connection failure so caller can fallback gracefully
    console.debug(`API [${endpoint}] notice:`, err.message);
    return null;
  }
}

export const api = {
  // Check if PC MongoDB server is alive
  async checkHealth() {
    return await request('/health');
  },
  async getHydrationData() {
    return await request('/hydrate');
  },

  // Products
  async getProducts() {
    return await request('/products');
  },
  async createProduct(product) {
    return await request('/products', { method: 'POST', body: JSON.stringify(product) });
  },
  async updateProduct(id, product) {
    return await request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(product) });
  },
  async deleteProduct(id) {
    return await request(`/products/${id}`, { method: 'DELETE' });
  },

  // Sales
  async getSales() {
    return await request('/sales');
  },
  async createSale(sale) {
    return await request('/sales', { method: 'POST', body: JSON.stringify(sale) });
  },

  // Customers
  async getCustomers() {
    return await request('/customers');
  },
  async createCustomer(customer) {
    return await request('/customers', { method: 'POST', body: JSON.stringify(customer) });
  },
  async updateCustomer(id, customer) {
    return await request(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(customer) });
  },
  async deleteCustomer(id) {
    return await request(`/customers/${id}`, { method: 'DELETE' });
  },

  // Stores
  async getStores() {
    return await request('/stores');
  },
  async createStore(store) {
    return await request('/stores', { method: 'POST', body: JSON.stringify(store) });
  },
  async deleteStore(id) {
    return await request(`/stores/${id}`, { method: 'DELETE' });
  },

  // Transfers
  async getTransfers() {
    return await request('/transfers');
  },
  async createTransfer(transfer) {
    return await request('/transfers', { method: 'POST', body: JSON.stringify(transfer) });
  },

  // Expenses
  async getExpenses() {
    return await request('/expenses');
  },
  async createExpense(expense) {
    return await request('/expenses', { method: 'POST', body: JSON.stringify(expense) });
  },
  async deleteExpense(id) {
    return await request(`/expenses/${id}`, { method: 'DELETE' });
  },

  // Suppliers
  async getSuppliers() {
    return await request('/suppliers');
  },
  async createSupplier(supplier) {
    return await request('/suppliers', { method: 'POST', body: JSON.stringify(supplier) });
  },
  async updateSupplier(id, supplier) {
    return await request(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(supplier) });
  },
  async deleteSupplier(id) {
    return await request(`/suppliers/${id}`, { method: 'DELETE' });
  },

  // Staff
  async getStaff() {
    return await request('/staff');
  },
  async createStaff(staffMember) {
    return await request('/staff', { method: 'POST', body: JSON.stringify(staffMember) });
  },
  async updateStaff(id, staffMember) {
    return await request(`/staff/${id}`, { method: 'PUT', body: JSON.stringify(staffMember) });
  },
  async deleteStaff(id) {
    return await request(`/staff/${id}`, { method: 'DELETE' });
  },

  // Discounts
  async getDiscounts() {
    return await request('/discounts');
  },
  async createDiscount(discount) {
    return await request('/discounts', { method: 'POST', body: JSON.stringify(discount) });
  },
  async updateDiscount(id, discount) {
    return await request(`/discounts/${id}`, { method: 'PUT', body: JSON.stringify(discount) });
  },
  async deleteDiscount(id) {
    return await request(`/discounts/${id}`, { method: 'DELETE' });
  },

  // Settings
  async getSettings() {
    return await request('/settings');
  },
  async updateSettings(settings) {
    return await request('/settings', { method: 'PUT', body: JSON.stringify(settings) });
  },
};
