import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/footwear_db';

app.use(cors());
app.use(express.json());

// Middleware to strip immutable MongoDB fields on update requests to avoid validation errors
app.use((req, res, next) => {
  if (req.method === 'PUT' && req.body) {
    delete req.body._id;
    delete req.body.id;
    delete req.body.__v;
    delete req.body.createdAt;
    delete req.body.updatedAt;
  }
  next();
});

// ============================================
// MONGOOSE SCHEMAS & MODELS
// ============================================

// Product Schema
const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  brand: { type: String, required: true },
  category: { type: String, required: true },
  gender: { type: String, default: 'Unisex' },
  sku: { type: String, required: true, unique: true },
  barcode: { type: String },
  costPrice: { type: Number, default: 0 },
  sellingPrice: { type: Number, required: true },
  mrp: { type: Number },
  description: { type: String },
  sizes: { type: Map, of: Number, default: {} },
  availableSizes: [{ type: String }],
  storeStock: { type: Map, of: Object, default: {} },
  colors: [{ type: String }],
  lowStockThreshold: { type: Number, default: 5 },
  status: { type: String, default: 'active' },
}, { timestamps: true });

// Sale Schema
const SaleSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, unique: true },
  type: { type: String, default: 'sale' },
  originalInvoiceNumber: { type: String },
  linkedSaleId: { type: String },
  returnId: { type: String },
  reason: { type: String },
  storeId: { type: String, default: 'store_downtown' },
  storeName: { type: String, default: 'Downtown Flagship' },
  customerId: { type: String },
  customerName: { type: String, default: 'Walk-in Customer' },
  customerPhone: { type: String },
  items: [{
    productId: String,
    productName: String,
    sku: String,
    size: String,
    quantity: Number,
    price: Number,
    costPrice: Number,
    discount: Number,
  }],
  subtotal: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  promoDiscount: { type: Number, default: 0 },
  pointsRedeemed: { type: Number, default: 0 },
  pointsDiscount: { type: Number, default: 0 },
  pointsEarned: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, required: true },
  paymentMode: { type: String, default: 'Cash' },
  status: { type: String, default: 'completed' },
  isOffline: { type: Boolean, default: false },
}, { timestamps: true });

// Customer Schema
const CustomerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String },
  email: { type: String },
  address: { type: String },
  totalSpend: { type: Number, default: 0 },
  visitCount: { type: Number, default: 0 },
  loyaltyPoints: { type: Number, default: 50 },
  pointsRedeemed: { type: Number, default: 0 },
  isLoyal: { type: Boolean, default: false },
}, { timestamps: true });

// Store Branch Schema
const StoreSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String },
  address: { type: String },
  phone: { type: String },
  isMain: { type: Boolean, default: false },
}, { timestamps: true });

// Transfer Schema
const TransferSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  productName: { type: String },
  sku: { type: String },
  size: { type: String },
  quantity: { type: Number, required: true },
  fromStoreId: { type: String, required: true },
  fromStoreName: { type: String },
  toStoreId: { type: String, required: true },
  toStoreName: { type: String },
  note: { type: String },
  status: { type: String, default: 'completed' },
}, { timestamps: true });

// Expense Schema
const ExpenseSchema = new mongoose.Schema({
  storeId: { type: String },
  category: { type: String, required: true },
  amount: { type: Number, required: true },
  description: { type: String },
  date: { type: String },
}, { timestamps: true });

// Supplier Schema
const SupplierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  contact: { type: String },
  email: { type: String },
  address: { type: String },
  brandsSupplied: [{ type: String }],
  amountDue: { type: Number, default: 0 },
  amountPaid: { type: Number, default: 0 },
}, { timestamps: true });

// Staff Schema
const StaffSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String, required: true },
  phone: { type: String },
  storeId: { type: String },
  salary: { type: Number, default: 0 },
  joiningDate: { type: String },
  status: { type: String, default: 'active' },
}, { timestamps: true });

// Discount Schema
const DiscountSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, default: 'percentage' },
  value: { type: Number, required: true },
  appliesTo: { type: String, default: 'all' },
  category: { type: String },
  startDate: { type: String },
  endDate: { type: String },
  status: { type: String, default: 'active' },
}, { timestamps: true });

// Settings Schema
const SettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'global_settings', unique: true },
  shopName: { type: String, default: 'FootWear Hub' },
  shopAddress: { type: String },
  shopPhone: { type: String },
  shopEmail: { type: String },
  gstNumber: { type: String },
  taxRate: { type: Number, default: 12 },
  lowStockDefault: { type: Number, default: 5 },
  loyaltyPointsPer100: { type: Number, default: 1 },
  loyaltyPointValue: { type: Number, default: 1 },
}, { timestamps: true });

export const Product = mongoose.model('Product', ProductSchema);
export const Sale = mongoose.model('Sale', SaleSchema);
export const Customer = mongoose.model('Customer', CustomerSchema);
export const Store = mongoose.model('Store', StoreSchema);
export const Transfer = mongoose.model('Transfer', TransferSchema);
export const Expense = mongoose.model('Expense', ExpenseSchema);
export const Supplier = mongoose.model('Supplier', SupplierSchema);
export const Staff = mongoose.model('Staff', StaffSchema);
export const Discount = mongoose.model('Discount', DiscountSchema);
export const Setting = mongoose.model('Setting', SettingsSchema);

// ============================================
// REST API ROUTES
// ============================================

// Health & Status
app.get('/api/health', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    const counts = {
      products: await Product.countDocuments(),
      sales: await Sale.countDocuments(),
      customers: await Customer.countDocuments(),
      stores: await Store.countDocuments(),
      transfers: await Transfer.countDocuments(),
      expenses: await Expense.countDocuments(),
    };
    res.json({
      status: isConnected ? 'connected' : 'connecting',
      database: MONGO_URI.includes('mongodb+srv') ? 'MongoDB Atlas (Cloud)' : 'Local MongoDB Server',
      collections: counts,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

app.get('/api/hydrate', async (req, res) => {
  try {
    const [products, sales, customers, stores, transfers, expenses, suppliers, staff, discounts, settingsDoc] = await Promise.all([
      Product.find().sort({ createdAt: -1 }),
      Sale.find().sort({ createdAt: -1 }),
      Customer.find().sort({ createdAt: -1 }),
      Store.find().sort({ createdAt: -1 }),
      Transfer.find().sort({ createdAt: -1 }),
      Expense.find().sort({ createdAt: -1 }),
      Supplier.find().sort({ createdAt: -1 }),
      Staff.find().sort({ createdAt: -1 }),
      Discount.find().sort({ createdAt: -1 }),
      Setting.findOne({ key: 'global_settings' }),
    ]);

    res.json({
      products,
      sales,
      customers,
      stores,
      transfers,
      expenses,
      suppliers,
      staff,
      discounts,
      settings: settingsDoc
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Products
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const id = req.params.id;
    let product;
    if (mongoose.Types.ObjectId.isValid(id)) {
      product = await Product.findByIdAndUpdate(id, req.body, { new: true });
    } else {
      product = await Product.findOneAndUpdate({ $or: [{ sku: id }, { _id: id }] }, req.body, { new: true });
    }
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (mongoose.Types.ObjectId.isValid(id)) {
      await Product.findByIdAndDelete(id);
    } else {
      await Product.findOneAndDelete({ $or: [{ sku: id }, { _id: id }] });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Sales
app.get('/api/sales', async (req, res) => {
  try {
    const sales = await Sale.find().sort({ createdAt: -1 });
    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales', async (req, res) => {
  try {
    const sale = new Sale(req.body);
    await sale.save();
    res.status(201).json(sale);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Customers
app.get('/api/customers', async (req, res) => {
  try {
    const customers = await Customer.find().sort({ totalSpend: -1 });
    res.json(customers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customers', async (req, res) => {
  try {
    const customer = new Customer(req.body);
    await customer.save();
    res.status(201).json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/customers/:id', async (req, res) => {
  try {
    await Customer.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Stores
app.get('/api/stores', async (req, res) => {
  try {
    const stores = await Store.find();
    res.json(stores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/stores', async (req, res) => {
  try {
    const store = new Store(req.body);
    await store.save();
    res.status(201).json(store);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/stores/:id', async (req, res) => {
  try {
    await Store.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Transfers
app.get('/api/transfers', async (req, res) => {
  try {
    const transfers = await Transfer.find().sort({ createdAt: -1 });
    res.json(transfers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/transfers', async (req, res) => {
  try {
    const transfer = new Transfer(req.body);
    await transfer.save();
    res.status(201).json(transfer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Expenses
app.get('/api/expenses', async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/expenses', async (req, res) => {
  try {
    const expense = new Expense(req.body);
    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/expenses/:id', async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Suppliers
app.get('/api/suppliers', async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ createdAt: -1 });
    res.json(suppliers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/suppliers', async (req, res) => {
  try {
    const supplier = new Supplier(req.body);
    await supplier.save();
    res.status(201).json(supplier);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/suppliers/:id', async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(supplier);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/suppliers/:id', async (req, res) => {
  try {
    await Supplier.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Staff
app.get('/api/staff', async (req, res) => {
  try {
    const staff = await Staff.find().sort({ createdAt: -1 });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/staff', async (req, res) => {
  try {
    const member = new Staff(req.body);
    await member.save();
    res.status(201).json(member);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/staff/:id', async (req, res) => {
  try {
    const member = await Staff.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(member);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/staff/:id', async (req, res) => {
  try {
    await Staff.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Discounts
app.get('/api/discounts', async (req, res) => {
  try {
    const discounts = await Discount.find().sort({ createdAt: -1 });
    res.json(discounts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/discounts', async (req, res) => {
  try {
    const discount = new Discount(req.body);
    await discount.save();
    res.status(201).json(discount);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/discounts/:id', async (req, res) => {
  try {
    const discount = await Discount.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(discount);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/discounts/:id', async (req, res) => {
  try {
    await Discount.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Settings
app.get('/api/settings', async (req, res) => {
  try {
    let settings = await Setting.findOne({ key: 'global_settings' });
    if (!settings) {
      settings = await Setting.create({ key: 'global_settings' });
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/settings', async (req, res) => {
  try {
    const settings = await Setting.findOneAndUpdate(
      { key: 'global_settings' },
      req.body,
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ============================================
// SEED LOCAL MONGODB IF EMPTY
// ============================================
async function seedLocalMongoDB() {
  try {
    const storeCount = await Store.countDocuments();
    if (storeCount === 0) {
      await Store.create([
        { name: 'Downtown Flagship', code: 'DTN', address: '42, Commercial St, Bangalore', isMain: true, phone: '+91 9876543210' },
        { name: 'Mall Galleria Outlet', code: 'GAL', address: 'Phoenix Marketcity, Whitefield', isMain: false, phone: '+91 9876543211' },
      ]);
    }
  } catch (err) {
    console.warn('Seed error (optional):', err.message);
  }
}

// ============================================
// START LOCAL MONGODB SERVER
// ============================================
const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) {
    return;
  }
  try {
    await mongoose.connect(MONGO_URI);
    const isAtlas = MONGO_URI.includes('mongodb+srv');
    console.log(`\n======================================================`);
    console.log(`🍃 Connected to ${isAtlas ? 'MongoDB Atlas (Cloud Database)' : 'Local MongoDB Server'}`);
    console.log(`======================================================\n`);
    seedLocalMongoDB();
  } catch (err) {
    const isAtlas = MONGO_URI.includes('mongodb+srv');
    console.warn(`\n⚠️ MongoDB Connection Error:`);
    console.warn(`Could not connect to ${isAtlas ? 'MongoDB Atlas' : 'Local MongoDB Server'} (${err.message}).`);
    
    if (isAtlas) {
      console.warn(`Attempting automatic fallback to Local MongoDB (mongodb://127.0.0.1:27017/footwear_db)...`);
      try {
        await mongoose.connect('mongodb://127.0.0.1:27017/footwear_db');
        console.log(`\n======================================================`);
        console.log(`🍃 Connected to Fallback Local MongoDB Server`);
        console.log(`======================================================\n`);
        seedLocalMongoDB();
      } catch (fallbackErr) {
        console.error(`❌ Fallback failed: Could not connect to Local MongoDB (${fallbackErr.message})`);
        console.warn(`Make sure MongoDB Service (mongod) is running on your Windows PC.\n`);
      }
    } else {
      console.warn(`Make sure MongoDB Service (mongod) is running on your PC.`);
      console.warn(`The frontend will continue operating seamlessly.\n`);
    }
  }
};

connectDB();

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 FootWear Hub Local MongoDB API server running on http://localhost:${PORT}`);
  });
}

export default app;
