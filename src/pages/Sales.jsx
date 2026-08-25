import './Sales.css';
import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import BarcodeScannerModal from '../components/common/BarcodeScannerModal';
import ReceiptModal from '../components/common/ReceiptModal';
import {
  Search,
  Plus,
  ShoppingCart,
  Eye,
  Trash2,
  Scan,
  Printer,
  Coins,
  QrCode,
  CreditCard,
  Notebook,
  ArrowLeft,
  X,
  PlusCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  formatCurrency,
  formatDateTime,
  PAYMENT_MODES,
} from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Sales() {
  const {
    sales,
    products,
    customers,
    activeStoreId,
    addSale,
    addCustomer,
    settings,
    discounts,
  } = useApp();

  const [search, setSearch] = useState('');
  const [newSaleOpen, setNewSaleOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [detailSale, setDetailSale] = useState(null);
  const [receiptSale, setReceiptSale] = useState(null);
  const [successSale, setSuccessSale] = useState(null);

  // New Sale Form State
  const [saleItems, setSaleItems] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [saleQty, setSaleQty] = useState(1);
  const [saleDiscount, setSaleDiscount] = useState(0);
  const [salePayment, setSalePayment] = useState('Cash');
  const [saleCustomer, setSaleCustomer] = useState('');
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [showNewCustForm, setShowNewCustForm] = useState(false);

  // Filter sales
  const filtered = useMemo(() => {
    if (!search) return sales;
    const s = search.toLowerCase();
    return sales.filter(sale =>
      sale.invoiceNumber.toLowerCase().includes(s) ||
      (sale.customerName || '').toLowerCase().includes(s) ||
      (sale.storeName || '').toLowerCase().includes(s)
    );
  }, [sales, search]);

  const todayStats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todaySales = sales.filter(s => s.createdAt.slice(0, 10) === today);
    const todayRefunds = todaySales.filter(s => s.type === 'refund');
    const todayOrders = todaySales.filter(s => s.type !== 'refund');
    return {
      count: todayOrders.length,
      refundCount: todayRefunds.length,
      revenue: todaySales.reduce((s, sale) => s + sale.total, 0),
    };
  }, [sales]);

  // Resolve active discount for a product
  const getProductActiveDiscount = (product) => {
    if (!discounts || discounts.length === 0 || !product) return null;
    const todayStr = new Date().toISOString().slice(0, 10);
    return discounts.find(d => {
      if (d.status !== 'active') return false;
      if (d.startDate && todayStr < d.startDate) return false;
      if (d.endDate && todayStr > d.endDate) return false;
      if (d.appliesTo === 'all') return true;
      if (d.appliesTo === 'category' && d.category === product.category) return true;
      return false;
    });
  };

  // Cart Calculations
  const saleSubtotal = useMemo(() => {
    return saleItems.reduce((s, i) => s + (i.price * i.quantity), 0);
  }, [saleItems]);

  const autoPromoDiscount = useMemo(() => {
    return saleItems.reduce((s, i) => s + (i.discount || 0), 0);
  }, [saleItems]);

  const saleTotal = useMemo(() => {
    return Math.max(0, saleSubtotal - autoPromoDiscount - saleDiscount);
  }, [saleSubtotal, autoPromoDiscount, saleDiscount]);

  const selectedProd = products.find(p => p.id === selectedProduct || p._id === selectedProduct);

  // Add Item to Cart
  const addItemToSale = (prod = selectedProd, sz = selectedSize, qty = saleQty) => {
    if (!prod || !sz) {
      toast.error('Select a footwear style and size');
      return;
    }
    const size = String(sz);
    const targetStoreStock = prod.sizes || {};
    const available = targetStoreStock[size] || 0;

    if (available < qty) {
      toast.error(`Only ${available} pairs available for Size ${size}`);
      return;
    }

    const pId = prod.id || prod._id;
    
    // Calculate promo discount on item if active
    const activeDiscount = getProductActiveDiscount(prod);
    let discountPerUnit = 0;
    if (activeDiscount) {
      discountPerUnit = activeDiscount.type === 'percentage' 
        ? (prod.sellingPrice * activeDiscount.value) / 100 
        : activeDiscount.value;
    }

    const existingIndex = saleItems.findIndex(i => i.productId === pId && i.size === size);
    if (existingIndex > -1) {
      const updated = [...saleItems];
      const newQty = updated[existingIndex].quantity + qty;
      if (newQty > available) {
        toast.error(`Cannot add more than ${available} available pairs`);
        return;
      }
      updated[existingIndex].quantity = newQty;
      updated[existingIndex].discount = discountPerUnit * newQty;
      setSaleItems(updated);
      toast.success(`Updated quantity for ${prod.name}`);
    } else {
      setSaleItems(prev => [
        ...prev,
        {
          productId: pId,
          productName: prod.name,
          sku: prod.sku,
          size,
          quantity: qty,
          price: prod.sellingPrice,
          costPrice: prod.costPrice,
          discount: discountPerUnit * qty,
          promoName: activeDiscount ? activeDiscount.name : null,
        },
      ]);
      toast.success(`Added ${prod.name} (Size ${size})`);
    }

    setSelectedProduct('');
    setSelectedSize('');
    setSaleQty(1);
  };

  // Handle Barcode Scanned result
  const handleBarcodeScanned = (scannedCode) => {
    const foundProduct = products.find(p =>
      (p.sku && p.sku.toUpperCase() === scannedCode.toUpperCase()) ||
      (p.barcode && p.barcode.toUpperCase() === scannedCode.toUpperCase()) ||
      (p.name && p.name.toUpperCase().includes(scannedCode.toUpperCase()))
    );

    if (!foundProduct) {
      toast.error(`No product found with SKU/Barcode "${scannedCode}"`);
      return;
    }

    const targetStoreStock = foundProduct.sizes || {};
    const availableSizes = Object.entries(targetStoreStock).filter(([_, qty]) => qty > 0);

    if (availableSizes.length === 0) {
      toast.error(`${foundProduct.name} is completely OUT OF STOCK!`);
      return;
    }

    const defaultSize = availableSizes[0][0];
    addItemToSale(foundProduct, defaultSize, 1);
  };

  const removeItem = (index) => {
    setSaleItems(prev => prev.filter((_, i) => i !== index));
  };

  const adjustCartQty = (index, delta) => {
    const updated = [...saleItems];
    const item = updated[index];
    const prod = products.find(p => p.id === item.productId || p._id === item.productId);
    if (!prod) return;

    const available = prod.sizes?.[item.size] || 0;
    const newQty = item.quantity + delta;

    if (newQty <= 0) {
      removeItem(index);
      return;
    }

    if (newQty > available) {
      toast.error(`Only ${available} pairs available in stock for Size ${item.size}`);
      return;
    }

    item.quantity = newQty;
    
    // Recalculate promo discount
    const activeDiscount = getProductActiveDiscount(prod);
    let discountPerUnit = 0;
    if (activeDiscount) {
      discountPerUnit = activeDiscount.type === 'percentage' 
        ? (prod.sellingPrice * activeDiscount.value) / 100 
        : activeDiscount.value;
    }
    item.discount = discountPerUnit * newQty;

    setSaleItems(updated);
  };

  // Complete Sale
  const handleCreateSale = async () => {
    if (saleItems.length === 0) {
      toast.error('Add at least one footwear item to cart');
      return;
    }

    let customerId = saleCustomer || null;
    let customerName = 'Walk-in Customer';
    let customerPhone = '';

    if (saleCustomer) {
      const cust = customers.find(c => c.id === saleCustomer || c._id === saleCustomer);
      if (cust) {
        customerName = cust.name;
        customerPhone = cust.phone || '';
      }
    } else if (showNewCustForm && newCustName.trim()) {
      const newCust = addCustomer({
        name: newCustName.trim(),
        phone: newCustPhone.trim(),
        email: '',
        address: '',
      });
      customerId = newCust.id || newCust._id;
      customerName = newCust.name;
      customerPhone = newCust.phone || '';
    }

    const invoiceNum = `INV-${new Date().getFullYear()}-${String(sales.length + 1).padStart(4, '0')}`;

    const newSaleObj = await addSale({
      invoiceNumber: invoiceNum,
      storeId: activeStoreId,
      customerId,
      customerName,
      customerPhone,
      items: saleItems,
      subtotal: saleSubtotal,
      discount: saleDiscount,
      promoDiscount: autoPromoDiscount,
      tax: 0,
      total: saleTotal,
      paymentMode: salePayment,
      status: 'completed',
      createdAt: new Date().toISOString(),
    });

    toast.success(`Sale ${invoiceNum} completed!`, { icon: '🎉' });
    setSuccessSale(newSaleObj);

    // Reset Form
    setSaleItems([]);
    setSaleDiscount(0);
    setSaleCustomer('');
    setNewCustName('');
    setNewCustPhone('');
    setShowNewCustForm(false);
  };

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice / Footwear Billed',
      sortable: true,
      render: (val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <strong style={{ color: row.type === 'refund' ? 'var(--color-danger)' : 'var(--color-accent-primary)' }}>{val}</strong>
            {row.type === 'refund' && <Badge variant="danger" size="sm">REFUND</Badge>}
          </div>
          <div 
            style={{ 
              fontSize: 11, 
              color: 'var(--color-text-secondary)', 
              fontWeight: 500,
              maxWidth: 240, 
              overflow: 'hidden', 
              textOverflow: 'ellipsis', 
              whiteSpace: 'nowrap' 
            }} 
            title={row.items.map(i => `${i.productName} (Size ${i.size})`).join(', ')}
          >
            {row.items.map(i => i.productName).join(', ')}
          </div>
        </div>
      ),
    },
    {
      key: 'customerName',
      label: 'Customer',
      sortable: true,
      render: (val, row) => (
        <div>
          <span style={{ fontWeight: 500 }}>{val}</span>
          {row.originalInvoiceNumber && (
            <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>For {row.originalInvoiceNumber}</div>
          )}
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      render: (items) => (
        <span>{items.reduce((s, i) => s + i.quantity, 0)} prs ({items.length} styles)</span>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      align: 'right',
      sortable: true,
      render: (val, row) => (
        <strong style={{ color: row.type === 'refund' ? 'var(--color-danger)' : undefined }}>
          {row.type === 'refund' ? `-${formatCurrency(Math.abs(val))}` : formatCurrency(val)}
        </strong>
      ),
    },
    {
      key: 'paymentMode',
      label: 'Payment',
      render: (val, row) => (
        <Badge variant={row.type === 'refund' ? 'danger' : 'default'} size="sm">
          {row.type === 'refund' ? `Refund: ${val}` : val}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      label: 'Date',
      sortable: true,
      render: (val) => formatDateTime(val),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '95px',
      render: (_, row) => (
        <div className="products__cell-actions">
          <button className="products__action-btn" onClick={() => setReceiptSale(row)} title="Print Receipt">
            <Printer size={16} />
          </button>
          <button className="products__action-btn" onClick={() => setDetailSale(row)} title="View Invoice">
            <Eye size={16} />
          </button>
        </div>
      ),
    },
  ];

  // Render Success Screen if sale was completed successfully
  if (newSaleOpen && successSale) {
    return (
      <div className="sales page-enter sales__pos-fullscreen" style={{ alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
        <div style={{
          textAlign: 'center',
          maxWidth: 440,
          background: 'var(--color-bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: 20,
          padding: 32,
          boxShadow: 'var(--shadow-xl)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20
        }} className="animate-scale-in">
          <div style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'rgba(0, 212, 170, 0.15)',
            color: 'var(--color-accent-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8
          }}>
            <CheckCircle2 size={40} />
          </div>

          <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Sale Completed!</h2>
          <p style={{ color: 'var(--color-text-tertiary)', fontSize: 14, margin: 0 }}>
            Invoice <strong>{successSale.invoiceNumber}</strong> has been successfully registered to the database.
          </p>

          <div style={{ width: '100%', background: 'var(--color-bg-glass)', borderRadius: 12, padding: 16, border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span>Customer:</span>
              <strong>{successSale.customerName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span>Payment Mode:</span>
              <strong>{successSale.paymentMode}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, borderTop: '1px dashed var(--border-color)', paddingTop: 8, marginTop: 4 }}>
              <span>Total Paid:</span>
              <strong style={{ color: 'var(--color-accent-secondary)', fontSize: 16 }}>{formatCurrency(successSale.total)}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
            <Button
              fullWidth
              variant="primary"
              icon={Printer}
              onClick={() => setReceiptSale(successSale)}
            >
              Print Thermal Receipt
            </Button>
            <Button
              fullWidth
              variant="secondary"
              icon={ShoppingCart}
              onClick={() => {
                setSuccessSale(null);
                setNewSaleOpen(true);
              }}
            >
              Start Next Sale / Bill
            </Button>
            <Button
              fullWidth
              variant="ghost"
              icon={ArrowLeft}
              onClick={() => {
                setSuccessSale(null);
                setNewSaleOpen(false);
              }}
            >
              Go to Invoice History
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // If POS Terminal is Open, render full screen billing layout
  if (newSaleOpen) {
    return (
      <div className="sales page-enter sales__pos-fullscreen">
        {/* POS Header */}
        <div className="sales__pos-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Button
              variant="ghost"
              icon={ArrowLeft}
              onClick={() => {
                setNewSaleOpen(false);
                setSaleItems([]);
                setSaleDiscount(0);
                setSaleCustomer('');
                setShowNewCustForm(false);
              }}
              style={{ padding: 8 }}
            >
              Invoices
            </Button>
            <h2 className="sales__pos-title">POS Billing Register</h2>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="secondary" icon={Scan} onClick={() => setScannerOpen(true)}>
              Scan Barcode / SKU
            </Button>
          </div>
        </div>

        {/* POS Two Column Dashboard */}
        <div className="sales__pos-grid">
          {/* Left Column: Cart & Footwear Picker */}
          <div className="sales__pos-left-card">
            {/* Pickers */}
            <div className="sales__pos-picker-section">
              <h3 className="sales__pos-section-title">Add Footwear</h3>
              <div className="sales__pos-picker-row">
                <div style={{ flex: 2, minWidth: 200 }}>
                  <Input
                    type="select"
                    value={selectedProduct}
                    onChange={(e) => {
                      setSelectedProduct(e.target.value);
                      setSelectedSize('');
                    }}
                  >
                    <option value="">Choose product style...</option>
                    {products
                      .filter(p => p.status === 'active')
                      .map(p => (
                        <option key={p.id || p._id} value={p.id || p._id}>
                          {p.name} — {p.brand} ({formatCurrency(p.sellingPrice)})
                        </option>
                      ))}
                  </Input>
                </div>

                <div style={{ flex: 1, minWidth: 100 }}>
                  <Input
                    type="select"
                    value={selectedSize}
                    onChange={(e) => setSelectedSize(e.target.value)}
                    disabled={!selectedProduct}
                  >
                    <option value="">Size</option>
                    {selectedProd &&
                      Object.entries(selectedProd.sizes || {})
                        .filter(([_, q]) => q > 0)
                        .map(([s, q]) => (
                          <option key={s} value={s}>
                            Size {s} ({q} left)
                          </option>
                        ))}
                  </Input>
                </div>

                <div style={{ width: 80 }}>
                  <Input
                    type="number"
                    min="1"
                    value={saleQty}
                    onChange={(e) => setSaleQty(parseInt(e.target.value, 10) || 1)}
                    disabled={!selectedProduct}
                  />
                </div>

                <Button
                  variant="secondary"
                  icon={Plus}
                  onClick={() => addItemToSale()}
                  disabled={!selectedProduct || !selectedSize}
                >
                  Add
                </Button>
              </div>
            </div>

            {/* Cart Table list */}
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <h3 className="sales__pos-section-title">Current Shopping Cart</h3>
              {saleItems.length > 0 ? (
                <div className="sales__pos-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="data-table__th">Product Model</th>
                        <th className="data-table__th data-table__th--center">Size</th>
                        <th className="data-table__th data-table__th--center">Quantity</th>
                        <th className="data-table__th data-table__th--right">Price</th>
                        <th className="data-table__th data-table__th--right">Subtotal</th>
                        <th className="data-table__th" style={{ width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {saleItems.map((item, i) => (
                        <tr key={i} className="data-table__row">
                          <td className="data-table__td">
                            <strong style={{ color: 'var(--color-text-primary)' }}>{item.productName}</strong>
                            <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>SKU: {item.sku}</div>
                            {item.discount > 0 && (
                              <div style={{ color: 'var(--color-success)', fontSize: 11, fontWeight: 500, marginTop: 2 }}>
                                🏷️ Promo: {item.promoName} (-{formatCurrency(item.discount)})
                              </div>
                            )}
                          </td>
                          <td className="data-table__td data-table__td--center">
                            <Badge variant="primary" size="sm">{item.size}</Badge>
                          </td>
                          <td className="data-table__td data-table__td--center">
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                              <button
                                className="sales__qty-btn"
                                onClick={() => adjustCartQty(i, -1)}
                              >
                                -
                              </button>
                              <strong style={{ minWidth: 20, display: 'inline-block' }}>{item.quantity}</strong>
                              <button
                                className="sales__qty-btn"
                                onClick={() => adjustCartQty(i, 1)}
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="data-table__td data-table__td--right">
                            {formatCurrency(item.price)}
                          </td>
                          <td className="data-table__td data-table__td--right">
                            <strong>{formatCurrency(item.price * item.quantity)}</strong>
                          </td>
                          <td className="data-table__td">
                            <button
                              className="products__action-btn products__action-btn--danger"
                              onClick={() => removeItem(i)}
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="sales__pos-cart-empty">
                  <ShoppingCart size={40} style={{ opacity: 0.25, marginBottom: 12 }} />
                  <p>Shopping cart is empty. Scan shoebox barcodes or choose products above to start billing.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Customer info & payment checkout details */}
          <div className="sales__pos-right-card">
            {/* Customer Section */}
            <div className="sales__pos-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <h3 className="sales__pos-section-title" style={{ margin: 0 }}>Customer Info</h3>
                <button
                  type="button"
                  onClick={() => setShowNewCustForm(!showNewCustForm)}
                  style={{
                    fontSize: 12,
                    color: 'var(--color-accent-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontWeight: 600,
                  }}
                >
                  <PlusCircle size={14} />
                  {showNewCustForm ? 'Choose Registered' : 'Add New'}
                </button>
              </div>

              {!showNewCustForm ? (
                <Input
                  type="select"
                  value={saleCustomer}
                  onChange={(e) => setSaleCustomer(e.target.value)}
                >
                  <option value="">Walk-in / Cash Customer</option>
                  {customers.map(c => (
                    <option key={c.id || c._id} value={c.id || c._id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))}
                </Input>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} className="animate-scale-in">
                  <Input
                    placeholder="New Customer Name"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                  />
                  <Input
                    placeholder="Mobile Number"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Payment Mode Selector Box */}
            <div className="sales__pos-section">
              <h3 className="sales__pos-section-title">Payment Method</h3>
              <div className="sales__payment-modes-grid">
                <button
                  type="button"
                  className={`sales__payment-card ${salePayment === 'Cash' ? 'sales__payment-card--active' : ''}`}
                  onClick={() => setSalePayment('Cash')}
                >
                  <Coins size={18} />
                  <span>Cash</span>
                </button>
                <button
                  type="button"
                  className={`sales__payment-card ${salePayment === 'UPI' ? 'sales__payment-card--active' : ''}`}
                  onClick={() => setSalePayment('UPI')}
                >
                  <QrCode size={18} />
                  <span>UPI / QR</span>
                </button>
                <button
                  type="button"
                  className={`sales__payment-card ${salePayment === 'Card' ? 'sales__payment-card--active' : ''}`}
                  onClick={() => setSalePayment('Card')}
                >
                  <CreditCard size={18} />
                  <span>Card</span>
                </button>
                <button
                  type="button"
                  className={`sales__payment-card ${salePayment === 'Credit' ? 'sales__payment-card--active' : ''}`}
                  onClick={() => setSalePayment('Credit')}
                >
                  <Notebook size={18} />
                  <span>Credit Log</span>
                </button>
              </div>
            </div>

            {/* Billing Totals Breakdown Box */}
            <div className="sales__checkout-summary-box">
              <div className="sales__summary-row">
                <span>Cart Subtotal</span>
                <strong>{formatCurrency(saleSubtotal)}</strong>
              </div>

              {autoPromoDiscount > 0 && (
                <div className="sales__summary-row" style={{ color: 'var(--color-success)' }}>
                  <span>Auto Promo Discount</span>
                  <strong>-{formatCurrency(autoPromoDiscount)}</strong>
                </div>
              )}

              <div className="sales__summary-row">
                <span>Cashier Discount (₹)</span>
                <input
                  type="number"
                  className="sales__summary-discount-input"
                  min="0"
                  value={saleDiscount}
                  onChange={(e) => setSaleDiscount(parseInt(e.target.value, 10) || 0)}
                  placeholder="0"
                />
              </div>

              <div className="sales__summary-row sales__summary-row--grand">
                <span>Grand Total</span>
                <span className="sales__grand-total-val">{formatCurrency(saleTotal)}</span>
              </div>

              <button
                type="button"
                className="sales__checkout-btn"
                onClick={handleCreateSale}
                disabled={saleItems.length === 0}
              >
                Complete Bill & Print Receipt
              </button>
            </div>
          </div>
        </div>

        {/* Barcode Scanner Modal */}
        <BarcodeScannerModal
          isOpen={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScan={handleBarcodeScanned}
          availableProducts={products}
        />
      </div>
    );
  }

  return (
    <div className="sales page-enter">
      <div className="sales__top">
        <div className="sales__stats">
          <div className="sales__kpi-box" title="Number of invoices created and billed today">
            <div className="sales__kpi-icon sales__kpi-icon--purple"><ShoppingCart size={20} /></div>
            <div className="sales__kpi-value">{todayStats.count}</div>
            <div className="sales__kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
              Today's Sales <span style={{ opacity: 0.5, fontSize: 11 }}>ⓘ</span>
            </div>
          </div>
          <div className="sales__kpi-box" title="Net cash/UPI/Card collected today after refunds">
            <div className="sales__kpi-icon sales__kpi-icon--green"><Coins size={20} /></div>
            <div className="sales__kpi-value sales__kpi-value--green">{formatCurrency(todayStats.revenue)}</div>
            <div className="sales__kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
              Net Revenue Today {todayStats.refundCount > 0 && <span style={{ color: 'var(--color-danger)', fontSize: 11 }}>({todayStats.refundCount} refund{todayStats.refundCount > 1 ? 's' : ''})</span>}
            </div>
          </div>
          <div className="sales__kpi-box" title="Total lifetime count of invoices billed since store registration">
            <div className="sales__kpi-icon sales__kpi-icon--teal"><Notebook size={20} /></div>
            <div className="sales__kpi-value sales__kpi-value--teal">{sales.length}</div>
            <div className="sales__kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
              Total Transactions <span style={{ opacity: 0.5, fontSize: 11 }}>ⓘ</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <Button icon={Plus} onClick={() => setNewSaleOpen(true)}>
            Open POS Register
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="sales__toolbar">
        <Input
          placeholder="Search invoices, customer names..."
          icon={Search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Sales History Table */}
      <DataTable
        columns={columns}
        data={filtered}
        rowClassName={(row) => row.type === 'refund' ? 'data-table__row--refund' : 'data-table__row--sale'}
        emptyMessage="No sales invoices recorded yet. Click 'Open POS Register' to create your first order!"
      />

      {/* Printable Receipt Modal */}
      <ReceiptModal
        isOpen={!!receiptSale}
        onClose={() => setReceiptSale(null)}
        sale={receiptSale}
        settings={settings}
      />

      {/* Invoice Details Modal */}
      <Modal
        isOpen={!!detailSale}
        onClose={() => setDetailSale(null)}
        title={detailSale ? `${detailSale.type === 'refund' ? 'Refund' : 'Invoice'} Details — ${detailSale.invoiceNumber}` : ''}
        size="md"
      >
        {detailSale && (
          <div className="sales__detail">
            <div className="sales__detail-meta">
              <div><span>Customer:</span><strong>{detailSale.customerName}</strong></div>
              <div><span>{detailSale.type === 'refund' ? 'Refund via' : 'Payment'}:</span><Badge variant={detailSale.type === 'refund' ? 'danger' : 'default'} size="sm">{detailSale.paymentMode}</Badge></div>
              <div><span>Date:</span><strong>{formatDateTime(detailSale.createdAt)}</strong></div>
              {detailSale.originalInvoiceNumber && (
                <div><span>Original Invoice:</span><strong>{detailSale.originalInvoiceNumber}</strong></div>
              )}
              {detailSale.reason && (
                <div><span>Reason:</span><strong>{detailSale.reason}</strong></div>
              )}
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <th className="data-table__th">Footwear</th>
                  <th className="data-table__th">Size</th>
                  <th className="data-table__th data-table__th--center">Qty</th>
                  <th className="data-table__th data-table__th--right">Price</th>
                </tr>
              </thead>
              <tbody>
                {detailSale.items.map((item, i) => (
                  <tr key={i} className="data-table__row">
                    <td className="data-table__td">{item.productName}</td>
                    <td className="data-table__td">{item.size}</td>
                    <td className="data-table__td data-table__td--center">{item.quantity}</td>
                    <td className="data-table__td data-table__td--right">{formatCurrency(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="sales__detail-totals">
              <div className="sales__total-row"><span>Subtotal</span><span>{formatCurrency(detailSale.subtotal)}</span></div>
              {detailSale.promoDiscount > 0 && <div className="sales__total-row" style={{ color: 'var(--color-success)' }}><span>Promo Discount</span><span>-{formatCurrency(detailSale.promoDiscount)}</span></div>}
              {detailSale.discount > 0 && <div className="sales__total-row"><span>Cashier Discount</span><span>-{formatCurrency(detailSale.discount)}</span></div>}
              <div className="sales__total-row sales__total-row--final">
                <span>{detailSale.type === 'refund' ? 'Amount Refunded' : 'Total'}</span>
                <span style={{ color: detailSale.type === 'refund' ? 'var(--color-danger)' : undefined }}>
                  {detailSale.type === 'refund' ? `-${formatCurrency(Math.abs(detailSale.total))}` : formatCurrency(detailSale.total)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
              <Button icon={Printer} onClick={() => setReceiptSale(detailSale)}>Print Receipt</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
