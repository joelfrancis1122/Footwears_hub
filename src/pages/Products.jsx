import './Products.css';
import { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import Barcode from '../components/common/Barcode';
import BarcodeScannerModal from '../components/common/BarcodeScannerModal';
import {
  Plus,
  Minus,
  Search,
  Trash2,
  Edit,
  Eye,
  Scan,
  Sparkles,
  RefreshCw,
  Printer,
  Boxes,
  AlertTriangle,
  PackageX,
  TrendingDown,
  Barcode as BarcodeIcon,
} from 'lucide-react';
import {
  formatCurrency,
  CATEGORIES,
  GENDERS,
  SHOE_SIZES,
  SIZE_GROUPS,
  getProductStockStatus,
  getProductSizes,
  getSizeStockStatus,
  sizeSort,
  generateSKU,
  getCategoriesByGender,
} from '../utils/helpers';
import toast from 'react-hot-toast';

const emptyProduct = {
  name: '',
  brand: '',
  category: '',
  gender: '',
  sku: '',
  barcode: '',
  description: '',
  costPrice: '',
  sellingPrice: '',
  mrp: '',
  availableSizes: [],
  sizes: {},
  colors: [],
  lowStockThreshold: 5,
  status: 'active',
};

export default function Products() {
  const { products, addProduct, updateProduct, deleteProduct, updateStock, settings } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState(''); // '' | 'warning' | 'danger'
  const [modalOpen, setModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [colorInput, setColorInput] = useState('');
  const [detailProduct, setDetailProduct] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Quick Stock Adjustment Modal
  const [stockAdjustModal, setStockAdjustModal] = useState(null); // { product, action: 'in' | 'out' }
  const [stockAdjustForm, setStockAdjustForm] = useState({ size: '', quantity: '1' });

  // Barcode Label Print Modal
  const [barcodePrintProduct, setBarcodePrintProduct] = useState(null);

  // Size group tab for the size selector
  const [sizeGroup, setSizeGroup] = useState('regular');

  // Calculate stock statistics for all products
  const productStockData = useMemo(() => {
    return products.map(p => {
      const sizes = p.sizes || {};
      const totalStock = Object.values(sizes).reduce((a, b) => a + b, 0);
      const status = getProductStockStatus(p, settings);
      return {
        ...p,
        totalStock,
        stockStatus: status,
      };
    });
  }, [products, settings]);

  // Overall KPI statistics
  const summaryStats = useMemo(() => {
    const totalStyles = productStockData.length;
    const totalPairs = productStockData.reduce((s, p) => s + p.totalStock, 0);
    const lowStock = productStockData.filter(p => p.stockStatus.color === 'warning').length;
    const outOfStock = productStockData.filter(p => p.stockStatus.color === 'danger').length;
    const totalValue = productStockData.reduce((s, p) => s + p.totalStock * (p.costPrice || p.sellingPrice || 0), 0);
    return { totalStyles, totalPairs, lowStock, outOfStock, totalValue };
  }, [productStockData]);

  // Filtered product list
  const filtered = useMemo(() => {
    return productStockData.filter(p => {
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.brand.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase()) ||
        (p.barcode && p.barcode.toLowerCase().includes(search.toLowerCase()));
      const matchCat = !filterCategory || p.category === filterCategory;
      const matchStatus = !filterStatus || p.stockStatus.color === filterStatus;
      return matchSearch && matchCat && matchStatus;
    });
  }, [productStockData, search, filterCategory, filterStatus]);

  const openAdd = () => {
    setEditProduct(null);
    setForm(emptyProduct);
    setColorInput('');
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditProduct(product);
    setForm({ 
      ...product,
      availableSizes: getProductSizes(product),
      sizes: product.sizes || {}
    });
    setColorInput('');
    setModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSizeChange = (size, qty) => {
    setForm(prev => ({
      ...prev,
      sizes: { ...prev.sizes, [size]: parseInt(qty, 10) || 0 },
    }));
  };

  // Toggle a size in the availableSizes array
  const toggleAvailableSize = (size) => {
    setForm(prev => {
      const current = prev.availableSizes || [];
      const isSelected = current.includes(size);
      let newAvailable;
      if (isSelected) {
        newAvailable = current.filter(s => s !== size);
        // Also remove stock for this size
        const newSizes = { ...prev.sizes };
        delete newSizes[size];
        return { ...prev, availableSizes: newAvailable, sizes: newSizes };
      } else {
        newAvailable = [...current, size].sort(sizeSort);
        return { ...prev, availableSizes: newAvailable };
      }
    });
  };

  // Select all / clear all sizes
  const selectAllSizes = () => {
    setForm(prev => ({ ...prev, availableSizes: [...SHOE_SIZES] }));
  };
  const clearAllSizes = () => {
    setForm(prev => ({ ...prev, availableSizes: [], sizes: {} }));
  };

  // Select all sizes in a specific group
  const selectGroupSizes = (groupKey) => {
    const group = SIZE_GROUPS.find(g => g.key === groupKey);
    if (!group) return;
    setForm(prev => {
      const current = prev.availableSizes || [];
      const merged = Array.from(new Set([...current, ...group.sizes])).sort(sizeSort);
      return { ...prev, availableSizes: merged };
    });
  };

  const addColor = () => {
    if (colorInput.trim() && !form.colors.includes(colorInput.trim())) {
      setForm(prev => ({ ...prev, colors: [...prev.colors, colorInput.trim()] }));
      setColorInput('');
    }
  };

  const removeColor = (color) => {
    setForm(prev => ({ ...prev, colors: prev.colors.filter(c => c !== color) }));
  };

  // Generate SKU / Barcode automatically
  const handleAutoGenerateSKU = () => {
    const newSKU = generateSKU(form.brand || 'FT', form.category || 'SH');
    setForm(prev => ({ ...prev, sku: newSKU, barcode: newSKU }));
    toast.success(`Generated SKU: ${newSKU}`);
  };

  // When a barcode is scanned in the Add Product modal
  const handleBarcodeScanned = (scannedCode) => {
    const existing = products.find(
      p =>
        (p.sku && p.sku.toUpperCase() === scannedCode.toUpperCase()) ||
        (p.barcode && p.barcode.toUpperCase() === scannedCode.toUpperCase())
    );

    if (existing && !editProduct) {
      toast('Product with this barcode already exists! Opening for edit / restock.', {
        icon: 'ℹ️',
      });
      openEdit(existing);
      return;
    }

    setForm(prev => ({
      ...prev,
      sku: scannedCode,
      barcode: scannedCode,
    }));
    toast.success(`Barcode linked: ${scannedCode}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.brand || !form.category || !form.sellingPrice) {
      toast.error('Please fill all required fields (Name, Brand, Category, Price)');
      return;
    }

    const finalSKU = form.sku ? form.sku.trim() : generateSKU(form.brand, form.category);

    // Validate at least one size is selected
    if (!form.availableSizes || form.availableSizes.length === 0) {
      toast.error('Please select at least one available size for this product');
      return;
    }

    const productData = {
      ...form,
      sku: finalSKU,
      barcode: form.barcode ? form.barcode.trim() : finalSKU,
      costPrice: parseFloat(form.costPrice) || 0,
      sellingPrice: parseFloat(form.sellingPrice) || 0,
      mrp: parseFloat(form.mrp) || parseFloat(form.sellingPrice) || 0,
      lowStockThreshold: parseInt(form.lowStockThreshold, 10) || 5,
      availableSizes: form.availableSizes,
    };

    if (editProduct) {
      updateProduct(productData);
      toast.success('Product details & barcode updated!');
    } else {
      addProduct(productData);
      toast.success(`Product "${productData.name}" added with Barcode ${productData.sku}!`);
    }
    setModalOpen(false);
  };

  const handleDelete = (product) => {
    setDeleteTarget(product);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const prodId = deleteTarget._id || deleteTarget.id || deleteTarget.sku;
    deleteProduct(prodId, deleteTarget.name);
    toast.success(`"${deleteTarget.name}" deleted from inventory`);
    setDeleteTarget(null);
  };

  // Quick Stock Adjustment Handler
  const openStockAdjustModal = (product, action) => {
    setStockAdjustModal({ product, action });
    const productSizes = getProductSizes(product);
    const firstSize = productSizes.find(s => (product.sizes?.[s] || 0) > 0) || productSizes[0];
    setStockAdjustForm({ size: String(firstSize), quantity: '1' });
  };

  const handleStockAdjustSubmit = async () => {
    const size = stockAdjustForm.size;
    const qty = parseInt(stockAdjustForm.quantity, 10);
    if (!size || !qty || qty <= 0) {
      toast.error('Please enter a valid size and quantity');
      return;
    }

    const { product, action } = stockAdjustModal;
    const currentQty = product.sizes?.[size] || 0;
    
    // Compute change delta
    const delta = action === 'in' ? qty : -Math.min(currentQty, qty);
    const newQty = currentQty + delta;

    await updateStock(product._id || product.id, size, delta, product.name);
    toast.success(`Stock ${action === 'in' ? 'added' : 'reduced'}: Size ${size} is now ${newQty} pairs`);
    setStockAdjustModal(null);
    setStockAdjustForm({ size: '', quantity: '1' });
  };

  const columns = [
    {
      key: 'name',
      label: 'Footwear Style',
      sortable: true,
      render: (val, row) => (
        <div className="products__cell-product">
          <div className="products__cell-info">
            <span className="products__cell-name">{row.name}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <BarcodeIcon size={12} color="var(--color-accent-primary)" />
              <span className="products__cell-sku">{row.sku} · {row.brand}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Badge variant="primary" size="sm">{val}</Badge>
          {row.gender && <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>{row.gender}</span>}
        </div>
      ),
    },
    {
      key: 'sellingPrice',
      label: 'Price & MRP',
      align: 'right',
      sortable: true,
      render: (val, row) => (
        <div style={{ textAlign: 'right' }}>
          <strong>{formatCurrency(val)}</strong>
          {row.mrp && row.mrp > val && (
            <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', textDecoration: 'line-through' }}>
              {formatCurrency(row.mrp)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'sizes',
      label: 'Sizes Available',
      render: (_, row) => {
        const productSizes = getProductSizes(row);
        const entries = productSizes.map(sz => ({ sz, count: row.sizes?.[sz] || 0 }));
        const hasStock = entries.filter(e => e.count > 0);
        const oosCount = entries.filter(e => e.count === 0).length;
        const sizeThreshold = Math.max(1, Math.floor((row.lowStockThreshold || settings?.lowStockDefault || 5) / 2));
        return (
          <div className="products__sizes-mini">
            {entries.length === 0 ? (
              <span className="products__sizes-empty">No sizes configured</span>
            ) : (
              entries.map(({ sz, count }) => (
                <div
                  key={sz}
                  className={`products__sz-box ${count === 0 ? 'products__sz-box--oos' : count <= sizeThreshold ? 'products__sz-box--low' : ''}`}
                  title={`Size ${sz}: ${count === 0 ? 'OUT OF STOCK' : count + ' pairs'}`}
                >
                  <span className="products__sz-num">{sz}</span>
                  {count === 0 ? (
                    <span className="products__sz-oos-label">OOS</span>
                  ) : (
                    <span className="products__sz-qty">{count}</span>
                  )}
                </div>
              ))
            )}
            {oosCount > 0 && hasStock.length > 0 && (
              <span className="products__sizes-oos-count" title="Sizes out of stock">
                {oosCount} OOS
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'stock',
      label: 'Total Stock',
      align: 'center',
      render: (_, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <Badge variant={row.stockStatus.color} size="sm" dot>
            {row.totalStock} prs
          </Badge>
          <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
            {row.stockStatus.label}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '140px',
      render: (_, row) => (
        <div className="products__cell-actions">
          <button
            type="button"
            className="stock__action-icon-btn stock__action-icon-btn--add"
            onClick={(e) => {
              e.stopPropagation();
              openStockAdjustModal(row, 'in');
            }}
            title="Stock In (+)"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            className="stock__action-icon-btn stock__action-icon-btn--sub"
            onClick={(e) => {
              e.stopPropagation();
              openStockAdjustModal(row, 'out');
            }}
            title="Stock Out (-)"
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            className="products__action-btn"
            onClick={(e) => {
              e.stopPropagation();
              setBarcodePrintProduct(row);
            }}
            title="Print Barcode Sticker"
          >
            <Printer size={15} />
          </button>
          <button
            type="button"
            className="products__action-btn"
            onClick={(e) => {
              e.stopPropagation();
              setDetailProduct(row);
            }}
            title="View Details & Barcode"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            className="products__action-btn"
            onClick={(e) => {
              e.stopPropagation();
              openEdit(row);
            }}
            title="Edit Style"
          >
            <Edit size={15} />
          </button>
          <button
            type="button"
            className="products__action-btn products__action-btn--danger"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row);
            }}
            title="Delete Style"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="products page-enter">
      {/* Top KPI Stats — Compact Square Boxes */}
      <div className="products__kpi-row">
        <div className="products__kpi-box" title="Total physical quantity of shoes currently in the store">
          <div className="products__kpi-icon products__kpi-icon--purple"><Boxes size={20} /></div>
          <div className="products__kpi-value">{summaryStats.totalPairs}</div>
          <div className="products__kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
            Total Pairs <span style={{ opacity: 0.5, fontSize: 11 }}>ⓘ</span>
          </div>
        </div>
        <div className="products__kpi-box" title="Number of styles with stock counts at or below low stock threshold levels">
          <div className="products__kpi-icon products__kpi-icon--amber"><AlertTriangle size={20} /></div>
          <div className="products__kpi-value products__kpi-value--warn">{summaryStats.lowStock}</div>
          <div className="products__kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
            Low Stock <span style={{ opacity: 0.5, fontSize: 11 }}>ⓘ</span>
          </div>
        </div>
        <div className="products__kpi-box" title="Number of styles that are completely sold out (0 pairs left)">
          <div className="products__kpi-icon products__kpi-icon--red"><PackageX size={20} /></div>
          <div className="products__kpi-value products__kpi-value--danger">{summaryStats.outOfStock}</div>
          <div className="products__kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
            Out of Stock <span style={{ opacity: 0.5, fontSize: 11 }}>ⓘ</span>
          </div>
        </div>
        <div className="products__kpi-box" title="Asset valuation: Sum of (Physical Stock * wholesale Cost Price) across all styles">
          <div className="products__kpi-icon products__kpi-icon--teal"><TrendingDown size={20} /></div>
          <div className="products__kpi-value products__kpi-value--teal">{formatCurrency(summaryStats.totalValue)}</div>
          <div className="products__kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
            Valuation <span style={{ opacity: 0.5, fontSize: 11 }}>ⓘ</span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="products__toolbar">
        <div className="products__toolbar-left">
          <Input
            placeholder="Search footwear style, brand, SKU..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <Input
            type="select"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Input>

          {/* Stock Filter Chips */}
          <div className="stock__filter-chips">
            <button
              type="button"
              className={`stock__filter-btn ${!filterStatus ? 'stock__filter-btn--active' : ''}`}
              onClick={() => setFilterStatus('')}
            >
              All ({summaryStats.totalStyles})
            </button>
            <button
              type="button"
              className={`stock__filter-btn stock__filter-btn--warn ${filterStatus === 'warning' ? 'stock__filter-btn--active' : ''}`}
              onClick={() => setFilterStatus('warning')}
            >
              Low ({summaryStats.lowStock})
            </button>
            <button
              type="button"
              className={`stock__filter-btn stock__filter-btn--danger ${filterStatus === 'danger' ? 'stock__filter-btn--active' : ''}`}
              onClick={() => setFilterStatus('danger')}
            >
              OOS ({summaryStats.outOfStock})
            </button>
          </div>
        </div>

        <Button icon={Plus} onClick={openAdd}>
          Add Footwear
        </Button>
      </div>

      {/* Products & Inventory Table */}
      <DataTable
        columns={columns}
        data={filtered}
        emptyMessage="No footwear styles found. Click 'Add Footwear' to register a new shoe model into inventory!"
      />

      {/* Add / Edit Footwear Modal (2-Column Compact No-Scroll Layout) */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editProduct ? 'Edit Footwear Style' : 'Add New Footwear Style'}
        size="lg"
      >
        <form className="modal__form" onSubmit={handleSubmit}>
          <div className="products__compact-grid">
            {/* Left Column: Product & Price Info */}
            <div className="products__compact-col">
              <div className="modal__form-row">
                <Input
                  label="Product / Model Name *"
                  name="name"
                  value={form.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Air Zoom Pegasus 40"
                  required
                />
                <Input
                  label="Brand *"
                  name="brand"
                  value={form.brand}
                  onChange={handleInputChange}
                  placeholder="e.g. Nike, Adidas, Puma"
                  required
                />
              </div>

              <div className="modal__form-row">
                <Input
                  label="Category *"
                  name="category"
                  type="select"
                  value={form.category}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select category</option>
                  {getCategoriesByGender(form.gender).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Input>

                <Input
                  label="Target Gender"
                  name="gender"
                  type="select"
                  value={form.gender}
                  onChange={handleInputChange}
                >
                  <option value="">Select gender</option>
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Input>
              </div>

              <div className="modal__form-row" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                <Input
                  label="Cost Price (₹)"
                  name="costPrice"
                  type="number"
                  value={form.costPrice}
                  onChange={handleInputChange}
                  placeholder="0"
                />
                <Input
                  label="Selling Price (₹) *"
                  name="sellingPrice"
                  type="number"
                  value={form.sellingPrice}
                  onChange={handleInputChange}
                  placeholder="0"
                  required
                />
                <Input
                  label="MRP (₹)"
                  name="mrp"
                  type="number"
                  value={form.mrp}
                  onChange={handleInputChange}
                  placeholder="0"
                />
              </div>

              <div className="modal__form-row">
                <Input
                  label="Low Stock Alert Threshold"
                  name="lowStockThreshold"
                  type="number"
                  value={form.lowStockThreshold}
                  onChange={handleInputChange}
                  placeholder="5"
                />
                <div className="products__colors-field" style={{ margin: 0 }}>
                  <label className="input-group__label">Color Tags</label>
                  <div className="products__colors-input-row">
                    <input
                      className="input-group__input"
                      value={colorInput}
                      onChange={(e) => setColorInput(e.target.value)}
                      placeholder="e.g. Black / Red"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addColor();
                        }
                      }}
                    />
                    <Button type="button" size="sm" variant="secondary" onClick={addColor}>
                      Add
                    </Button>
                  </div>
                  <div className="products__colors-list" style={{ marginTop: 4 }}>
                    {form.colors.map((c) => (
                      <Badge key={c} variant="default" size="sm">
                        {c}
                        <button
                          type="button"
                          onClick={() => removeColor(c)}
                          className="products__color-remove"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Barcode Scanning & Size Matrix */}
            <div className="products__compact-col">
              <div className="products__barcode-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label className="input-group__label" style={{ margin: 0, fontWeight: 700 }}>
                    Barcode / SKU
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      icon={Scan}
                      onClick={() => setScannerOpen(true)}
                    >
                      Camera Scan
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      icon={Sparkles}
                      onClick={handleAutoGenerateSKU}
                    >
                      Auto SKU
                    </Button>
                  </div>
                </div>

                <Input
                  name="sku"
                  value={form.sku}
                  onChange={handleInputChange}
                  placeholder="SKU or scan shoebox barcode..."
                  style={{ fontFamily: 'monospace', fontWeight: 600 }}
                />

                {form.sku && (
                  <div className="products__barcode-preview">
                    <Barcode value={form.sku} height={36} />
                  </div>
                )}
              </div>

              {/* Available Sizes Selector — Tabbed Groups */}
              <div className="products__size-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label className="input-group__label" style={{ margin: 0, fontWeight: 700 }}>
                    Select Available Sizes *
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="products__size-action-btn" onClick={selectAllSizes}>All</button>
                    <button type="button" className="products__size-action-btn" onClick={clearAllSizes}>Clear</button>
                  </div>
                </div>

                {/* Size Group Tabs */}
                <div className="products__size-tabs">
                  {SIZE_GROUPS.map(group => (
                    <button
                      key={group.key}
                      type="button"
                      className={`products__size-tab ${sizeGroup === group.key ? 'products__size-tab--active' : ''}`}
                      onClick={() => setSizeGroup(group.key)}
                    >
                      {group.label}
                      {(form.availableSizes || []).filter(s => group.sizes.includes(s)).length > 0 && (
                        <span className="products__size-tab-count">
                          {(form.availableSizes || []).filter(s => group.sizes.includes(s)).length}
                        </span>
                      )}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="products__size-action-btn"
                    style={{ marginLeft: 'auto', fontSize: 10 }}
                    onClick={() => selectGroupSizes(sizeGroup)}
                  >
                    Select All {SIZE_GROUPS.find(g => g.key === sizeGroup)?.label}
                  </button>
                </div>

                {/* Size Chips for Active Group */}
                <div className="products__size-selector">
                  {(SIZE_GROUPS.find(g => g.key === sizeGroup)?.sizes || []).map((size) => {
                    const isSelected = (form.availableSizes || []).includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        className={`products__size-chip ${isSelected ? 'products__size-chip--selected' : ''}`}
                        onClick={() => toggleAvailableSize(size)}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stock Quantity Matrix — only for selected sizes */}
              {(form.availableSizes || []).length > 0 && (
                <div className="products__size-box">
                  <label className="input-group__label" style={{ marginBottom: 4, fontWeight: 700 }}>
                    Stock Quantity per Size
                  </label>
                  <div className="products__size-grid">
                    {(form.availableSizes || []).sort(sizeSort).map((size) => (
                      <div key={size} className="products__size-item">
                        <span className="products__size-num">{size}</span>
                        <input
                          type="number"
                          min="0"
                          className="products__size-input"
                          value={form.sizes[size] || ''}
                          onChange={(e) => handleSizeChange(size, e.target.value)}
                          placeholder="0"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="modal__form-actions" style={{ marginTop: 12 }}>
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editProduct ? 'Update Footwear' : 'Save Footwear with Barcode'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Stock In / Out Adjustment Modal */}
      <Modal
        isOpen={!!stockAdjustModal}
        onClose={() => setStockAdjustModal(null)}
        title={stockAdjustModal?.action === 'in' ? `Stock In (+): ${stockAdjustModal?.product.name}` : `Stock Out (-): ${stockAdjustModal?.product.name}`}
        size="sm"
      >
        <div className="modal__form">
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            {stockAdjustModal?.action === 'in'
              ? 'Receive new pairs into inventory without opening the full edit form.'
              : 'Write off damaged or returned pairs from inventory.'}
          </p>

          <div className="modal__form-row">
            <Input
              label="Select Shoe Size *"
              type="select"
              value={stockAdjustForm.size}
              onChange={(e) => setStockAdjustForm(prev => ({ ...prev, size: e.target.value }))}
            >
              {getProductSizes(stockAdjustModal?.product).map(sz => {
                const qty = stockAdjustModal?.product.sizes?.[sz] || 0;
                return (
                  <option key={sz} value={sz}>
                    Size {sz} (Current: {qty} prs){qty === 0 ? ' — OOS' : ''}
                  </option>
                );
              })}
            </Input>

            <Input
              label={stockAdjustModal?.action === 'in' ? 'Quantity to Add *' : 'Quantity to Deduct *'}
              type="number"
              min="1"
              value={stockAdjustForm.quantity}
              onChange={(e) => setStockAdjustForm(prev => ({ ...prev, quantity: e.target.value }))}
              placeholder="e.g. 5"
              autoFocus
            />
          </div>

          <div className="modal__form-actions">
            <Button variant="ghost" onClick={() => setStockAdjustModal(null)}>Cancel</Button>
            <Button
              variant={stockAdjustModal?.action === 'in' ? 'primary' : 'danger'}
              onClick={handleStockAdjustSubmit}
            >
              {stockAdjustModal?.action === 'in' ? 'Confirm Stock In' : 'Confirm Stock Out'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Barcode Label Print Modal */}
      <Modal
        isOpen={!!barcodePrintProduct}
        onClose={() => setBarcodePrintProduct(null)}
        title={`Print Barcode Sticker — ${barcodePrintProduct?.name}`}
        size="sm"
      >
        {barcodePrintProduct && (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{
              background: '#ffffff',
              color: '#000000',
              padding: '16px',
              borderRadius: '8px',
              margin: '0 auto 16px',
              display: 'inline-block',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 2 }}>{settings?.shopName || 'FootWear Hub'}</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{barcodePrintProduct.name}</div>
              <div style={{ fontSize: 11, color: '#555', marginBottom: 8 }}>{barcodePrintProduct.brand} · {barcodePrintProduct.category}</div>
              <Barcode value={barcodePrintProduct.sku} height={45} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, fontWeight: 700 }}>
                <span>MRP: {formatCurrency(barcodePrintProduct.mrp || barcodePrintProduct.sellingPrice)}</span>
                <span style={{ color: '#16a34a' }}>Price: {formatCurrency(barcodePrintProduct.sellingPrice)}</span>
              </div>
            </div>

            <div className="modal__form-actions" style={{ justifyContent: 'center' }}>
              <Button variant="ghost" onClick={() => setBarcodePrintProduct(null)}>Close</Button>
              <Button icon={Printer} onClick={() => window.print()}>Print Label</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Product Detail Modal */}
      <Modal
        isOpen={!!detailProduct}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name || 'Product Details'}
        size="md"
      >
        {detailProduct && (
          <div className="products__detail">
            <div className="products__detail-header">
              <div>
                <span className="products__detail-brand">{detailProduct.brand}</span>
                <h3 className="products__detail-name">{detailProduct.name}</h3>
                <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                  <Badge variant="primary" size="sm">{detailProduct.category}</Badge>
                  {detailProduct.gender && <Badge variant="default" size="sm">{detailProduct.gender}</Badge>}
                </div>
              </div>
              <div className="products__detail-price">
                <span className="products__detail-selling">{formatCurrency(detailProduct.sellingPrice)}</span>
                {detailProduct.mrp && <span className="products__detail-mrp">MRP: {formatCurrency(detailProduct.mrp)}</span>}
              </div>
            </div>

            {/* Barcode Display */}
            <div className="products__detail-barcode-card">
              <span className="products__detail-sku-label">Retail Barcode & SKU:</span>
              <Barcode value={detailProduct.sku} height={50} />
            </div>

            {/* Size Breakdown — only shows product's available sizes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h4 style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Stock by Size
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {getProductSizes(detailProduct).map((size) => {
                  const qty = detailProduct.sizes?.[size] || 0;
                  const isZero = qty === 0;
                  const sizeThreshold = Math.max(1, Math.floor((detailProduct.lowStockThreshold || settings?.lowStockDefault || 5) / 2));
                  const isLow = qty > 0 && qty <= sizeThreshold;
                  return (
                    <div
                      key={size}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                        padding: '8px 12px',
                        minWidth: 56,
                        borderRadius: 8,
                        background: isZero
                          ? 'rgba(255, 71, 87, 0.08)'
                          : isLow
                          ? 'rgba(255, 184, 0, 0.1)'
                          : 'rgba(0, 212, 170, 0.1)',
                        border: `1px solid ${
                          isZero
                            ? 'rgba(255, 71, 87, 0.2)'
                            : isLow
                            ? 'rgba(255, 184, 0, 0.25)'
                            : 'rgba(0, 212, 170, 0.2)'
                        }`,
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-tertiary)' }}>
                        Size {size}
                      </span>
                      {isZero ? (
                        <strong style={{ fontSize: 13, fontWeight: 800, color: 'var(--color-danger)' }}>
                          OOS
                        </strong>
                      ) : (
                        <strong style={{
                          fontSize: 18,
                          fontWeight: 800,
                          color: isLow
                            ? 'var(--color-warning)'
                            : 'var(--color-accent-secondary)',
                        }}>
                          {qty}
                        </strong>
                      )}
                      <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
                        {isZero ? 'Out of Stock' : qty === 1 ? 'pair' : 'pairs'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="modal__form-actions">
              <Button variant="ghost" onClick={() => setDetailProduct(null)}>
                Close
              </Button>
              <Button
                icon={Printer}
                variant="secondary"
                onClick={() => {
                  setBarcodePrintProduct(detailProduct);
                  setDetailProduct(null);
                }}
              >
                Print Barcode
              </Button>
              <Button
                icon={Edit}
                onClick={() => {
                  openEdit(detailProduct);
                  setDetailProduct(null);
                }}
              >
                Edit Style
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Footwear Style"
        size="sm"
      >
        <div style={{ padding: '8px 0' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-text-primary)', marginBottom: '16px' }}>
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong> from your inventory?
          </p>
          <div className="modal__form-actions" style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon={Trash2} onClick={confirmDelete}>
              Delete Footwear
            </Button>
          </div>
        </div>
      </Modal>

      {/* Camera Barcode Scanner Modal */}
      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScanned}
      />
    </div>
  );
}
