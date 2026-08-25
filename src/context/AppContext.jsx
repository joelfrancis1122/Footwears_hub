import { createContext, useContext, useReducer, useEffect, useCallback, useState } from 'react';
import {
  seedProducts,
  seedCustomers,
  seedSuppliers,
  seedSales,
  seedExpenses,
  seedStaff,
  seedSettings,
  seedStores,
  seedTransfers,
} from '../data/seedData';
import { generateId, calculateEarnedPoints, getCustomerLoyaltyTier } from '../utils/helpers';
import { mongo } from '../db/mongoClient';
import { api } from '../api/apiClient';

const AppContext = createContext(null);

// ---- Action Types ----
const ACTIONS = {
  HYDRATE_DATA: 'HYDRATE_DATA',

  // Stores
  SET_STORES: 'SET_STORES',
  ADD_STORE: 'ADD_STORE',
  UPDATE_STORE: 'UPDATE_STORE',
  DELETE_STORE: 'DELETE_STORE',
  SET_ACTIVE_STORE: 'SET_ACTIVE_STORE',

  // Transfers
  ADD_TRANSFER: 'ADD_TRANSFER',

  // Products
  SET_PRODUCTS: 'SET_PRODUCTS',
  ADD_PRODUCT: 'ADD_PRODUCT',
  UPDATE_PRODUCT: 'UPDATE_PRODUCT',
  DELETE_PRODUCT: 'DELETE_PRODUCT',
  UPDATE_STOCK: 'UPDATE_STOCK',

  // Sales
  SET_SALES: 'SET_SALES',
  ADD_SALE: 'ADD_SALE',

  // Returns
  SET_RETURNS: 'SET_RETURNS',
  ADD_RETURN: 'ADD_RETURN',

  // Customers
  SET_CUSTOMERS: 'SET_CUSTOMERS',
  ADD_CUSTOMER: 'ADD_CUSTOMER',
  UPDATE_CUSTOMER: 'UPDATE_CUSTOMER',
  DELETE_CUSTOMER: 'DELETE_CUSTOMER',

  // Suppliers
  SET_SUPPLIERS: 'SET_SUPPLIERS',
  ADD_SUPPLIER: 'ADD_SUPPLIER',
  UPDATE_SUPPLIER: 'UPDATE_SUPPLIER',
  DELETE_SUPPLIER: 'DELETE_SUPPLIER',

  // Expenses
  SET_EXPENSES: 'SET_EXPENSES',
  ADD_EXPENSE: 'ADD_EXPENSE',
  DELETE_EXPENSE: 'DELETE_EXPENSE',

  // Staff
  SET_STAFF: 'SET_STAFF',
  ADD_STAFF: 'ADD_STAFF',
  UPDATE_STAFF: 'UPDATE_STAFF',
  DELETE_STAFF: 'DELETE_STAFF',

  // Discounts
  SET_DISCOUNTS: 'SET_DISCOUNTS',
  ADD_DISCOUNT: 'ADD_DISCOUNT',
  UPDATE_DISCOUNT: 'UPDATE_DISCOUNT',
  DELETE_DISCOUNT: 'DELETE_DISCOUNT',

  // Settings
  SET_SETTINGS: 'SET_SETTINGS',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',

  // Activity
  ADD_ACTIVITY: 'ADD_ACTIVITY',

  // Theme
  TOGGLE_THEME: 'TOGGLE_THEME',
};

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem('footwear_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (e) {}
  return 'dark';
};

const fallbackState = {
  stores: seedStores,
  activeStoreId: 'store_downtown',
  transfers: seedTransfers,
  products: seedProducts,
  sales: seedSales,
  returns: [],
  customers: seedCustomers,
  suppliers: seedSuppliers,
  expenses: seedExpenses,
  staff: seedStaff,
  discounts: [],
  settings: seedSettings,
  activities: [],
  theme: getInitialTheme(),
  isMongoConnected: false,
};

function appReducer(state, action) {
  switch (action.type) {
    case ACTIONS.HYDRATE_DATA:
      return {
        ...state,
        ...action.payload,
      };

    // Stores
    case ACTIONS.SET_STORES:
      return { ...state, stores: action.payload };
    case ACTIONS.ADD_STORE:
      return { ...state, stores: [...state.stores, action.payload] };
    case ACTIONS.UPDATE_STORE:
      return {
        ...state,
        stores: state.stores.map(s => (s.id === action.payload.id || s._id === action.payload._id ? { ...s, ...action.payload } : s)),
      };
    case ACTIONS.DELETE_STORE:
      return {
        ...state,
        stores: state.stores.filter(s => s.id !== action.payload && s._id !== action.payload),
        activeStoreId: state.activeStoreId === action.payload ? state.stores[0]?.id || 'store_downtown' : state.activeStoreId,
      };
    case ACTIONS.SET_ACTIVE_STORE:
      return { ...state, activeStoreId: action.payload };

    // Stock Transfers
    case ACTIONS.ADD_TRANSFER: {
      const transfer = action.payload;
      return {
        ...state,
        transfers: [transfer, ...state.transfers],
        products: state.products.map(p => {
          if (p.id === transfer.productId || p._id === transfer.productId) {
            const storeStock = { ...p.storeStock } || {};
            const fromStock = { ...(storeStock[transfer.fromStoreId] || p.sizes || {}) };
            const toStock = { ...(storeStock[transfer.toStoreId] || p.sizes || {}) };

            fromStock[transfer.size] = Math.max(0, (fromStock[transfer.size] || 0) - transfer.quantity);
            toStock[transfer.size] = (toStock[transfer.size] || 0) + transfer.quantity;

            storeStock[transfer.fromStoreId] = fromStock;
            storeStock[transfer.toStoreId] = toStock;

            return {
              ...p,
              storeStock,
              updatedAt: new Date().toISOString(),
            };
          }
          return p;
        }),
      };
    }

    // Products
    case ACTIONS.SET_PRODUCTS:
      return { ...state, products: action.payload };
    case ACTIONS.ADD_PRODUCT:
      return { ...state, products: [action.payload, ...state.products] };
    case ACTIONS.UPDATE_PRODUCT: {
      const targetId = action.payload.id || action.payload._id;
      return {
        ...state,
        products: state.products.map(p =>
          (p.id === targetId || p._id === targetId) ? { ...p, ...action.payload, updatedAt: new Date().toISOString() } : p
        ),
      };
    }
    case ACTIONS.DELETE_PRODUCT: {
      const targetId = String(action.payload);
      return {
        ...state,
        products: state.products.filter(p => {
          const pId = String(p._id || p.id || '');
          const rawId = String(p.id || '');
          const rawMongoId = String(p._id || '');
          const sku = String(p.sku || '');
          return pId !== targetId && rawId !== targetId && rawMongoId !== targetId && sku !== targetId;
        }),
      };
    }
    case ACTIONS.UPDATE_STOCK: {
      const { productId, size, quantity, storeId } = action.payload;
      const targetStoreId = storeId || state.activeStoreId;

      return {
        ...state,
        products: state.products.map(p => {
          if (p.id === productId || p._id === productId) {
            const newSizes = { ...(p.sizes || {}) };
            newSizes[size] = Math.max(0, (newSizes[size] || 0) + quantity);

            const storeStock = { ...(p.storeStock || {}) };
            const specificStore = { ...(storeStock[targetStoreId] || p.sizes || {}) };
            specificStore[size] = Math.max(0, (specificStore[size] || 0) + quantity);
            storeStock[targetStoreId] = specificStore;

            return { ...p, sizes: newSizes, storeStock, updatedAt: new Date().toISOString() };
          }
          return p;
        }),
      };
    }

    // Sales
    case ACTIONS.SET_SALES:
      return { ...state, sales: action.payload };
    case ACTIONS.ADD_SALE:
      return { ...state, sales: [action.payload, ...state.sales] };

    // Returns
    case ACTIONS.SET_RETURNS:
      return { ...state, returns: action.payload };
    case ACTIONS.ADD_RETURN:
      return { ...state, returns: [action.payload, ...state.returns] };

    // Customers
    case ACTIONS.SET_CUSTOMERS:
      return { ...state, customers: action.payload };
    case ACTIONS.ADD_CUSTOMER:
      return { ...state, customers: [action.payload, ...state.customers] };
    case ACTIONS.UPDATE_CUSTOMER: {
      const targetId = action.payload.id || action.payload._id;
      return {
        ...state,
        customers: state.customers.map(c =>
          (c.id === targetId || c._id === targetId) ? { ...c, ...action.payload } : c
        ),
      };
    }
    case ACTIONS.DELETE_CUSTOMER:
      return { ...state, customers: state.customers.filter(c => c.id !== action.payload && c._id !== action.payload) };

    // Suppliers
    case ACTIONS.SET_SUPPLIERS:
      return { ...state, suppliers: action.payload };
    case ACTIONS.ADD_SUPPLIER:
      return { ...state, suppliers: [action.payload, ...state.suppliers] };
    case ACTIONS.UPDATE_SUPPLIER: {
      const targetId = action.payload.id || action.payload._id;
      return {
        ...state,
        suppliers: state.suppliers.map(s =>
          (s.id === targetId || s._id === targetId) ? { ...s, ...action.payload } : s
        ),
      };
    }
    case ACTIONS.DELETE_SUPPLIER:
      return { ...state, suppliers: state.suppliers.filter(s => s.id !== action.payload && s._id !== action.payload) };

    // Expenses
    case ACTIONS.SET_EXPENSES:
      return { ...state, expenses: action.payload };
    case ACTIONS.ADD_EXPENSE:
      return { ...state, expenses: [action.payload, ...state.expenses] };
    case ACTIONS.DELETE_EXPENSE:
      return { ...state, expenses: state.expenses.filter(e => e.id !== action.payload && e._id !== action.payload) };

    // Staff
    case ACTIONS.SET_STAFF:
      return { ...state, staff: action.payload };
    case ACTIONS.ADD_STAFF:
      return { ...state, staff: [action.payload, ...state.staff] };
    case ACTIONS.UPDATE_STAFF: {
      const targetId = action.payload.id || action.payload._id;
      return {
        ...state,
        staff: state.staff.map(s =>
          (s.id === targetId || s._id === targetId) ? { ...s, ...action.payload } : s
        ),
      };
    }
    case ACTIONS.DELETE_STAFF:
      return { ...state, staff: state.staff.filter(s => s.id !== action.payload && s._id !== action.payload) };

    // Discounts
    case ACTIONS.SET_DISCOUNTS:
      return { ...state, discounts: action.payload };
    case ACTIONS.ADD_DISCOUNT:
      return { ...state, discounts: [action.payload, ...state.discounts] };
    case ACTIONS.UPDATE_DISCOUNT: {
      const targetId = action.payload.id || action.payload._id;
      return {
        ...state,
        discounts: state.discounts.map(d =>
          (d.id === targetId || d._id === targetId) ? { ...d, ...action.payload } : d
        ),
      };
    }
    case ACTIONS.DELETE_DISCOUNT:
      return { ...state, discounts: state.discounts.filter(d => d.id !== action.payload && d._id !== action.payload) };

    // Settings
    case ACTIONS.SET_SETTINGS:
      return { ...state, settings: action.payload };
    case ACTIONS.UPDATE_SETTINGS:
      return { ...state, settings: { ...state.settings, ...action.payload } };

    // Activity
    case ACTIONS.ADD_ACTIVITY:
      return { ...state, activities: [action.payload, ...state.activities].slice(0, 60) };

    // Theme
    case ACTIONS.TOGGLE_THEME: {
      const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('footwear_theme', nextTheme);
      } catch (e) {}
      return { ...state, theme: nextTheme };
    }

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, fallbackState);
  const [isLocalMongoServerUp, setIsLocalMongoServerUp] = useState(false);

  // Initialize and check local PC MongoDB server & fallback
  useEffect(() => {
    async function loadData() {
      // 1. Check if PC MongoDB backend server is up
      const health = await api.checkHealth();
      if (health && health.status === 'connected') {
        setIsLocalMongoServerUp(true);
        console.log('🍃 Local PC MongoDB Backend Connected: http://localhost:5000/api');

        const [hydration, returnsFromLocal] = await Promise.all([
          api.getHydrationData(),
          mongo.returns.find({}, { sort: { createdAt: -1 } }),
        ]);

        let hydrationData = hydration;
        if (!hydrationData) {
          console.warn('Hydration endpoint returned null/error. Fetching from individual endpoints...');
          try {
            const [products, sales, customers, stores, transfers, expenses, suppliers, staff, discounts, settingsDoc] = await Promise.all([
              api.getProducts(),
              api.getSales(),
              api.getCustomers(),
              api.getStores(),
              api.getTransfers(),
              api.getExpenses(),
              api.getSuppliers(),
              api.getStaff(),
              api.getDiscounts(),
              api.getSettings(),
            ]);
            hydrationData = {
              products,
              sales,
              customers,
              stores,
              transfers,
              expenses,
              suppliers,
              staff,
              discounts,
              settings: settingsDoc,
            };
          } catch (e) {
            console.error('Failed to fetch from individual endpoints:', e);
          }
        }

        if (hydrationData) {
          dispatch({
            type: ACTIONS.HYDRATE_DATA,
            payload: {
              products: hydrationData.products || [],
              sales: (hydrationData.sales || []).map(s => {
                if (s && s.type !== 'refund' && (s.total < 0 || (s.invoiceNumber && s.invoiceNumber.startsWith('RFN-')))) {
                  return { ...s, type: 'refund' };
                }
                return s;
              }),
              returns: returnsFromLocal || [],
              customers: hydrationData.customers || [],
              stores: hydrationData.stores?.length ? hydrationData.stores : seedStores,
              transfers: hydrationData.transfers || [],
              expenses: hydrationData.expenses || [],
              suppliers: hydrationData.suppliers || [],
              staff: hydrationData.staff || [],
              discounts: hydrationData.discounts || [],
              settings: hydrationData.settings || seedSettings,
              isMongoConnected: true,
            },
          });
          return;
        }
      }

      // 2. Fallback to Local MongoDB Client Engine
      await mongo.seedIfEmpty({
        stores: seedStores,
        products: seedProducts,
        customers: seedCustomers,
        sales: seedSales,
        transfers: seedTransfers,
        suppliers: seedSuppliers,
        expenses: seedExpenses,
        staff: seedStaff,
        settings: seedSettings,
      });

      const [products, sales, customers, stores, transfers, suppliers, expenses, staff, discounts, settingsDoc, returns] = await Promise.all([
        mongo.products.find({}),
        mongo.sales.find({}, { sort: { createdAt: -1 } }),
        mongo.customers.find({}),
        mongo.stores.find({}),
        mongo.transfers.find({}, { sort: { createdAt: -1 } }),
        mongo.suppliers.find({}),
        mongo.expenses.find({}),
        mongo.staff.find({}),
        mongo.discounts.find({}),
        mongo.settings.findOne({ _id: 'global_settings' }),
        mongo.returns.find({}, { sort: { createdAt: -1 } }),
      ]);

      dispatch({
        type: ACTIONS.HYDRATE_DATA,
        payload: {
          products: products || [],
          sales: (sales || []).map(s => {
            if (s && s.type !== 'refund' && (s.total < 0 || (s.invoiceNumber && s.invoiceNumber.startsWith('RFN-')))) {
              return { ...s, type: 'refund' };
            }
            return s;
          }),
          returns: returns || [],
          customers: customers || [],
          stores: stores.length > 0 ? stores : seedStores,
          transfers: transfers || [],
          suppliers: suppliers || [],
          expenses: expenses || [],
          staff: staff || [],
          discounts: discounts || [],
          settings: settingsDoc || seedSettings,
          isMongoConnected: true,
        },
      });
    }

    loadData();
  }, []);

  // Monitor network status


  // Apply theme & persist to localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem('footwear_theme', state.theme);
    } catch (e) {}
  }, [state.theme]);

  const addActivity = useCallback((type, message) => {
    const act = { id: generateId(), type, message, createdAt: new Date().toISOString() };
    mongo.activities.insertOne(act);
    dispatch({ type: ACTIONS.ADD_ACTIVITY, payload: act });
  }, []);

  // Store Management
  const setActiveStoreId = useCallback((storeId) => {
    dispatch({ type: ACTIONS.SET_ACTIVE_STORE, payload: storeId });
    const s = state.stores.find(x => x.id === storeId || x._id === storeId);
    if (s) addActivity('system', `Switched active branch to ${s.name}`);
  }, [state.stores, addActivity]);

  const addStore = useCallback(async (storeData) => {
    let newStore = await api.createStore(storeData);
    if (!newStore) newStore = await mongo.stores.insertOne({ ...storeData, isMain: false });
    dispatch({ type: ACTIONS.ADD_STORE, payload: newStore });
    addActivity('system', `Created new store branch: ${storeData.name}`);
    return newStore;
  }, [addActivity]);

  const updateStore = useCallback(async (storeData) => {
    const id = storeData._id || storeData.id;
    await mongo.stores.updateOne({ _id: id }, { $set: storeData });
    dispatch({ type: ACTIONS.UPDATE_STORE, payload: storeData });
  }, []);

  const deleteStore = useCallback(async (storeId, storeName) => {
    await api.deleteStore(storeId);
    await mongo.stores.deleteOne({ $or: [{ _id: storeId }, { id: storeId }] });
    dispatch({ type: ACTIONS.DELETE_STORE, payload: storeId });
    addActivity('system', `Deleted store branch: ${storeName}`);
  }, [addActivity]);

  // Stock Transfer between branches
  const transferStock = useCallback(async ({ productId, size, quantity, fromStoreId, toStoreId, note = '' }) => {
    const product = state.products.find(p => p.id === productId || p._id === productId);
    const fromStore = state.stores.find(s => s.id === fromStoreId || s._id === fromStoreId);
    const toStore = state.stores.find(s => s.id === toStoreId || s._id === toStoreId);

    const newTransfer = {
      productId,
      productName: product?.name || 'Product',
      sku: product?.sku || '',
      size: String(size),
      quantity: Number(quantity),
      fromStoreId,
      fromStoreName: fromStore?.name || fromStoreId,
      toStoreId,
      toStoreName: toStore?.name || toStoreId,
      note,
      status: 'completed',
    };

    let savedTransfer = await api.createTransfer(newTransfer);
    if (!savedTransfer) savedTransfer = await mongo.transfers.insertOne(newTransfer);

    // Update product stock
    if (product) {
      const storeStock = { ...product.storeStock } || {};
      const fromStock = { ...(storeStock[fromStoreId] || product.sizes || {}) };
      const toStock = { ...(storeStock[toStoreId] || product.sizes || {}) };

      fromStock[size] = Math.max(0, (fromStock[size] || 0) - Number(quantity));
      toStock[size] = (toStock[size] || 0) + Number(quantity);

      storeStock[fromStoreId] = fromStock;
      storeStock[toStoreId] = toStock;

      const pId = product._id || product.id;
      await api.updateProduct(pId, { storeStock });
      await mongo.products.updateOne({ _id: pId }, { $set: { storeStock } });
    }

    dispatch({ type: ACTIONS.ADD_TRANSFER, payload: savedTransfer });
    addActivity('stock', `Transferred ${quantity} prs of ${product?.name} (Size ${size})`);
    return savedTransfer;
  }, [state.products, state.stores, addActivity]);

  // Product actions
  const addProduct = useCallback(async (product) => {
    const newProductDoc = {
      ...product,
      storeStock: {
        [state.activeStoreId]: product.sizes || {},
      },
    };

    // Save to PC MongoDB server & local store
    let saved = await api.createProduct(newProductDoc);
    if (!saved) saved = await mongo.products.insertOne(newProductDoc);

    dispatch({ type: ACTIONS.ADD_PRODUCT, payload: saved });
    addActivity('product', `Added new product to MongoDB: ${product.name}`);
    return saved;
  }, [state.activeStoreId, addActivity]);

  const updateProduct = useCallback(async (product) => {
    const id = product._id || product.id;
    await api.updateProduct(id, product);
    await mongo.products.updateOne({ _id: id }, { $set: product });
    dispatch({ type: ACTIONS.UPDATE_PRODUCT, payload: product });
    addActivity('product', `Updated product: ${product.name}`);
  }, [addActivity]);

  const deleteProduct = useCallback(async (id, name) => {
    dispatch({ type: ACTIONS.DELETE_PRODUCT, payload: id });
    addActivity('product', `Deleted product: ${name || id}`);
    try {
      await api.deleteProduct(id);
    } catch (e) {
      console.warn('API delete error:', e);
    }
    try {
      await mongo.products.deleteOne({ _id: id });
    } catch (e) {
      console.warn('Local mongo delete error:', e);
    }
  }, [addActivity]);

  const updateStock = useCallback(async (productId, size, quantity, productName, storeId) => {
    const targetStore = storeId || state.activeStoreId;
    const prod = state.products.find(p => p.id === productId || p._id === productId);

    if (prod) {
      const newSizes = { ...(prod.sizes || {}) };
      newSizes[size] = Math.max(0, (newSizes[size] || 0) + quantity);

      const storeStock = { ...(prod.storeStock || {}) };
      const specificStore = { ...(storeStock[targetStore] || prod.sizes || {}) };
      specificStore[size] = Math.max(0, (specificStore[size] || 0) + quantity);
      storeStock[targetStore] = specificStore;

      const pId = prod._id || prod.id;
      await api.updateProduct(pId, { sizes: newSizes, storeStock });
      await mongo.products.updateOne({ _id: pId }, { $set: { sizes: newSizes, storeStock } });
    }

    dispatch({ type: ACTIONS.UPDATE_STOCK, payload: { productId, size, quantity, storeId: targetStore } });
    addActivity('stock', `Stock updated for ${productName} (Size ${size}: ${quantity > 0 ? '+' : ''}${quantity})`);
  }, [state.activeStoreId, state.products, addActivity]);

  // Sale action
  const addSale = useCallback(async (sale) => {
    const currentStore = state.stores.find(s => s.id === (sale.storeId || state.activeStoreId) || s._id === (sale.storeId || state.activeStoreId));

    const saleDoc = {
      ...sale,
      storeId: sale.storeId || state.activeStoreId,
      storeName: currentStore?.name || 'Main Branch',
    };

    let savedSale = await api.createSale(saleDoc);
    if (!savedSale) savedSale = await mongo.sales.insertOne(saleDoc);

    dispatch({ type: ACTIONS.ADD_SALE, payload: savedSale });

    // Deduct stock in MongoDB
    for (const item of sale.items) {
      const p = state.products.find(prod => prod.id === item.productId || prod._id === item.productId);
      if (p) {
        const newSizes = { ...(p.sizes || {}) };
        newSizes[item.size] = Math.max(0, (newSizes[item.size] || 0) - item.quantity);

        const storeStock = { ...(p.storeStock || {}) };
        const branchStock = { ...(storeStock[savedSale.storeId] || p.sizes || {}) };
        branchStock[item.size] = Math.max(0, (branchStock[item.size] || 0) - item.quantity);
        storeStock[savedSale.storeId] = branchStock;

        const pId = p._id || p.id;
        await api.updateProduct(pId, { sizes: newSizes, storeStock });
        await mongo.products.updateOne({ _id: pId }, { $set: { sizes: newSizes, storeStock } });

        dispatch({
          type: ACTIONS.UPDATE_STOCK,
          payload: { productId: item.productId, size: item.size, quantity: -item.quantity, storeId: savedSale.storeId },
        });
      }
    }

    // Update customer in MongoDB (visit count & total spend only)
    if (sale.customerId) {
      const customer = state.customers.find(c => c.id === sale.customerId || c._id === sale.customerId);
      if (customer) {
        const newTotalSpend = (customer.totalSpend || 0) + sale.total;
        const newVisitCount = (customer.visitCount || 0) + 1;

        const custUpdate = {
          totalSpend: newTotalSpend,
          visitCount: newVisitCount,
        };

        const cId = customer._id || customer.id;
        await api.updateCustomer(cId, custUpdate);
        await mongo.customers.updateOne({ _id: cId }, { $set: custUpdate });

        dispatch({
          type: ACTIONS.UPDATE_CUSTOMER,
          payload: {
            id: customer.id || customer._id,
            _id: customer._id || customer.id,
            ...custUpdate,
          },
        });
      }
    }

    addActivity('sale', `Sale ${sale.invoiceNumber} stored in MongoDB — ₹${sale.total}`);
    return savedSale;
  }, [state.stores, state.activeStoreId, state.products, state.customers, addActivity]);

  // Return action
  const addReturn = useCallback(async (returnData) => {
    const savedReturn = await mongo.returns.insertOne(returnData);
    const saleDoc = state.sales.find(s => s.id === returnData.saleId || s._id === returnData.saleId);
    const refundAmount = returnData.refundAmount ?? returnData.items.reduce((s, i) => s + (i.price * i.quantity), 0);
    const currentStore = state.stores.find(s => s.id === (saleDoc?.storeId || state.activeStoreId) || s._id === (saleDoc?.storeId || state.activeStoreId));

    // Restock returned items in state and DB
    for (const item of returnData.items) {
      const p = state.products.find(prod => prod.id === item.productId || prod._id === item.productId);
      if (p) {
        const newSizes = { ...(p.sizes || {}) };
        newSizes[item.size] = (newSizes[item.size] || 0) + item.quantity;

        const storeStock = { ...(p.storeStock || {}) };
        const storeId = saleDoc?.storeId || state.activeStoreId;

        const branchStock = { ...(storeStock[storeId] || p.sizes || {}) };
        branchStock[item.size] = (branchStock[item.size] || 0) + item.quantity;
        storeStock[storeId] = branchStock;

        const pId = p._id || p.id;
        await api.updateProduct(pId, { sizes: newSizes, storeStock });
        await mongo.products.updateOne({ _id: pId }, { $set: { sizes: newSizes, storeStock } });

        dispatch({
          type: ACTIONS.UPDATE_STOCK,
          payload: { productId: item.productId, size: item.size, quantity: item.quantity, storeId },
        });
      }
    }

    // Create refund record in billing (negative sale so revenue adjusts automatically)
    const refundCount = state.sales.filter(s => s.type === 'refund').length + 1;
    const refundInvoice = `RFN-${new Date().getFullYear()}-${String(refundCount).padStart(4, '0')}`;
    const refundDoc = {
      type: 'refund',
      invoiceNumber: refundInvoice,
      originalInvoiceNumber: returnData.invoiceNumber,
      linkedSaleId: returnData.saleId,
      returnId: savedReturn._id || savedReturn.id,
      storeId: saleDoc?.storeId || state.activeStoreId,
      storeName: saleDoc?.storeName || currentStore?.name || 'Main Branch',
      customerId: saleDoc?.customerId || null,
      customerName: saleDoc?.customerName || 'Walk-in Customer',
      customerPhone: saleDoc?.customerPhone || '',
      items: returnData.items,
      subtotal: refundAmount,
      discount: 0,
      promoDiscount: 0,
      tax: 0,
      total: -Math.abs(refundAmount),
      paymentMode: returnData.refundMethod || 'Cash',
      reason: returnData.reason,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };

    let savedRefund = await api.createSale(refundDoc);
    if (!savedRefund) savedRefund = await mongo.sales.insertOne(refundDoc);
    dispatch({ type: ACTIONS.ADD_SALE, payload: savedRefund });

    // Reverse customer lifetime spend for registered customers
    if (saleDoc?.customerId) {
      const customer = state.customers.find(c => c.id === saleDoc.customerId || c._id === saleDoc.customerId);
      if (customer) {
        const newTotalSpend = Math.max(0, (customer.totalSpend || 0) - refundAmount);
        const custUpdate = { totalSpend: newTotalSpend };
        const cId = customer._id || customer.id;
        await api.updateCustomer(cId, custUpdate);
        await mongo.customers.updateOne({ _id: cId }, { $set: custUpdate });
        dispatch({
          type: ACTIONS.UPDATE_CUSTOMER,
          payload: {
            id: customer.id || customer._id,
            _id: customer._id || customer.id,
            ...custUpdate,
          },
        });
      }
    }

    dispatch({ type: ACTIONS.ADD_RETURN, payload: { ...savedReturn, refundInvoiceNumber: refundInvoice } });
    addActivity('return', `Refund ${refundInvoice} issued for ${returnData.invoiceNumber} — ${refundAmount} returned via ${returnData.refundMethod || 'Cash'}`);
    return { ...savedReturn, refund: savedRefund };
  }, [state.products, state.sales, state.customers, state.stores, state.activeStoreId, addActivity]);

  // Customer actions
  const addCustomer = useCallback(async (customer) => {
    const newDoc = {
      ...customer,
      totalSpend: 0,
      visitCount: 0,
      loyaltyPoints: customer.loyaltyPoints !== undefined ? Number(customer.loyaltyPoints) : 50,
      pointsRedeemed: 0,
      isLoyal: false,
    };
    let saved = await api.createCustomer(newDoc);
    if (!saved) saved = await mongo.customers.insertOne(newDoc);
    dispatch({ type: ACTIONS.ADD_CUSTOMER, payload: saved });
    addActivity('customer', `Customer saved to MongoDB: ${customer.name}`);
    return saved;
  }, [addActivity]);

  const updateCustomer = useCallback(async (customer) => {
    const id = customer._id || customer.id;
    await api.updateCustomer(id, customer);
    await mongo.customers.updateOne({ _id: id }, { $set: customer });
    dispatch({ type: ACTIONS.UPDATE_CUSTOMER, payload: customer });
  }, []);

  const deleteCustomer = useCallback(async (id, name) => {
    await api.deleteCustomer(id);
    await mongo.customers.deleteOne({ _id: id });
    dispatch({ type: ACTIONS.DELETE_CUSTOMER, payload: id });
    addActivity('customer', `Deleted customer: ${name}`);
  }, [addActivity]);

  // Suppliers & Expenses
  const addSupplier = useCallback(async (supplier) => {
    let saved = await api.createSupplier(supplier);
    if (!saved) saved = await mongo.suppliers.insertOne(supplier);
    dispatch({ type: ACTIONS.ADD_SUPPLIER, payload: saved });
    return saved;
  }, []);

  const updateSupplier = useCallback(async (supplier) => {
    const id = supplier._id || supplier.id;
    await api.updateSupplier(id, supplier);
    await mongo.suppliers.updateOne({ _id: id }, { $set: supplier });
    dispatch({ type: ACTIONS.UPDATE_SUPPLIER, payload: supplier });
  }, []);

  const deleteSupplier = useCallback(async (id, name) => {
    await api.deleteSupplier(id);
    await mongo.suppliers.deleteOne({ $or: [{ _id: id }, { id }] });
    dispatch({ type: ACTIONS.DELETE_SUPPLIER, payload: id });
    if (name) addActivity('system', `Deleted supplier: ${name}`);
  }, [addActivity]);

  const addExpense = useCallback(async (expense) => {
    let saved = await api.createExpense({ ...expense, storeId: expense.storeId || state.activeStoreId });
    if (!saved) saved = await mongo.expenses.insertOne({ ...expense, storeId: expense.storeId || state.activeStoreId });
    dispatch({ type: ACTIONS.ADD_EXPENSE, payload: saved });
    return saved;
  }, [state.activeStoreId]);

  const deleteExpense = useCallback(async (id) => {
    const expenseId = id?._id || id?.id || id;
    if (!expenseId) return;
    await api.deleteExpense(expenseId);
    await mongo.expenses.deleteOne({ _id: expenseId });
    dispatch({ type: ACTIONS.DELETE_EXPENSE, payload: expenseId });
  }, []);

  // Staff
  const addStaff = useCallback(async (staffMember) => {
    let saved = await api.createStaff({ ...staffMember, status: 'active' });
    if (!saved) saved = await mongo.staff.insertOne({ ...staffMember, status: 'active' });
    dispatch({ type: ACTIONS.ADD_STAFF, payload: saved });
    return saved;
  }, []);

  const updateStaff = useCallback(async (staffMember) => {
    const id = staffMember._id || staffMember.id;
    await api.updateStaff(id, staffMember);
    await mongo.staff.updateOne({ _id: id }, { $set: staffMember });
    dispatch({ type: ACTIONS.UPDATE_STAFF, payload: staffMember });
  }, []);

  const deleteStaff = useCallback(async (id, name) => {
    await api.deleteStaff(id);
    await mongo.staff.deleteOne({ _id: id });
    dispatch({ type: ACTIONS.DELETE_STAFF, payload: id });
  }, []);

  // Discounts
  const addDiscount = useCallback(async (discount) => {
    let saved = await api.createDiscount(discount);
    if (!saved) saved = await mongo.discounts.insertOne(discount);
    dispatch({ type: ACTIONS.ADD_DISCOUNT, payload: saved });
    return saved;
  }, []);

  const updateDiscount = useCallback(async (discount) => {
    const id = discount._id || discount.id;
    await api.updateDiscount(id, discount);
    await mongo.discounts.updateOne({ _id: id }, { $set: discount });
    dispatch({ type: ACTIONS.UPDATE_DISCOUNT, payload: discount });
  }, []);

  const deleteDiscount = useCallback(async (id, name) => {
    await api.deleteDiscount(id);
    await mongo.discounts.deleteOne({ _id: id });
    dispatch({ type: ACTIONS.DELETE_DISCOUNT, payload: id });
  }, []);

  // Settings
  const updateSettings = useCallback(async (newSettings) => {
    await api.updateSettings(newSettings);
    await mongo.settings.updateOne({ _id: 'global_settings' }, { $set: newSettings });
    dispatch({ type: ACTIONS.UPDATE_SETTINGS, payload: newSettings });
    addActivity('settings', 'MongoDB settings document updated');
  }, [addActivity]);

  const toggleTheme = useCallback(() => {
    dispatch({ type: ACTIONS.TOGGLE_THEME });
  }, []);

  // Export / Import MongoDB Dump
  const exportData = useCallback(async () => {
    const dump = await mongo.exportDump();
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `footwearhub_mongodb_dump_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const importData = useCallback(async (jsonString) => {
    try {
      const dump = JSON.parse(jsonString);
      await mongo.importDump(dump);
      addActivity('system', 'MongoDB restored from dump file');
      window.location.reload();
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  }, [addActivity]);

  const value = {
    ...state,
    mongo,
    isLocalMongoServerUp,

    // Multi-store
    setActiveStoreId,
    addStore,
    updateStore,
    deleteStore,
    transferStock,

    // Products & Stock
    addProduct,
    updateProduct,
    deleteProduct,
    updateStock,

    // Sales & Returns
    addSale,
    addReturn,

    // Customers & Loyalty
    addCustomer,
    updateCustomer,
    deleteCustomer,

    // Suppliers & Expenses
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addExpense,
    deleteExpense,

    // Staff & Discounts
    addStaff,
    updateStaff,
    deleteStaff,
    addDiscount,
    updateDiscount,
    deleteDiscount,

    // Settings & Theme
    updateSettings,
    toggleTheme,

    // Backup
    exportData,
    importData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
