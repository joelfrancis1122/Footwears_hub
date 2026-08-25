import './Stock.css';
import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import Barcode from '../components/common/Barcode';
import {
  Search,
  Plus,
  Minus,
  AlertTriangle,
  PackageX,
  TrendingDown,
  Printer,
  Boxes,
} from 'lucide-react';
import { formatCurrency, getProductStockStatus, SHOE_SIZES, getProductSizes } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Stock() {
  const {
    products,
    updateStock,
    settings,
  } = useApp();

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Stock In / Out Modal
  const [stockModal, setStockModal] = useState(null); // { product, action: 'in' | 'out' }
  const [stockForm, setStockForm] = useState({ size: '', quantity: '' });

  // Barcode Label Print Modal
  const [barcodePrintProduct, setBarcodePrintProduct] = useState(null);

  // Compute stock data
  const productStockData = useMemo(() => {
    return products.map(p => {
      const targetSizes = p.sizes || {};
      const totalStock = Object.values(targetSizes).reduce((a, b) => a + b, 0);
      const status = getProductStockStatus(p, settings);

      return {
        ...p,
        activeSizes: targetSizes,
        totalStock,
        stockStatus: status,
      };
    });
  }, [products, settings]);

  const filtered = useMemo(() => {
    return productStockData.filter(p => {
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.brand.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !filterStatus || p.stockStatus.color === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [productStockData, search, filterStatus]);

  const summaryStats = useMemo(() => {
    const totalPairs = productStockData.reduce((s, p) => s + p.totalStock, 0);
    const lowStock = productStockData.filter(p => p.stockStatus.color === 'warning').length;
    const outOfStock = productStockData.filter(p => p.stockStatus.color === 'danger').length;
    const totalValue = productStockData.reduce((s, p) => s + p.totalStock * (p.costPrice || p.sellingPrice || 0), 0);
    return { totalPairs, lowStock, outOfStock, totalValue };
  }, [productStockData]);

  // Handle Quick Stock In / Out
  const handleStockUpdate = async () => {
    const size = stockForm.size;
    const qty = parseInt(stockForm.quantity, 10);
    if (!size || !qty || qty <= 0) {
      toast.error('Please enter a valid size and quantity');
      return;
    }

    const { product, action } = stockModal;
    const currentQty = product.activeSizes?.[size] || 0;
    
    // Compute change delta
    const delta = action === 'in' ? qty : -Math.min(currentQty, qty);
    const newQty = currentQty + delta;

    await updateStock(product.id || product._id, size, delta, product.name);
    toast.success(`Stock ${action === 'in' ? 'added' : 'reduced'}: Size ${size} is now ${newQty} pairs`);
    setStockModal(null);
    setStockForm({ size: '', quantity: '' });
  };

  const openStockModal = (product, action) => {
    setStockModal({ product, action });
    const productSizes = getProductSizes(product);
    const firstSize = productSizes.find(s => (product.activeSizes?.[s] || 0) > 0) || productSizes[0];
    setStockForm({ size: String(firstSize), quantity: '1' });
  };

  const columns = [
    {
      key: 'name',
      label: 'Footwear Model',
      sortable: true,
      render: (val, row) => (
        <div className="stock__model-cell">
          <strong>{val}</strong>
          <span className="stock__model-sku">{row.sku} · {row.brand}</span>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (val) => <Badge variant="primary" size="sm">{val}</Badge>,
    },
    {
      key: 'sizes',
      label: 'Size Breakdown',
      render: (_, row) => {
        const productSizes = getProductSizes(row);
        const sizeThreshold = Math.max(1, Math.floor((row.lowStockThreshold || settings?.lowStockDefault || 5) / 2));
        return (
          <div className="stock__size-chips-grid">
            {productSizes.map(sz => {
              const count = row.activeSizes?.[sz] || 0;
              return (
                <span
                  key={sz}
                  className={`stock__size-chip ${count === 0 ? 'stock__size-chip--oos' : count <= sizeThreshold ? 'stock__size-chip--low' : ''}`}
                  title={`Size ${sz}: ${count === 0 ? 'OUT OF STOCK' : count + ' pairs in stock'}`}
                >
                  <small className="stock__size-label">{sz}</small>
                  {count === 0 ? (
                    <strong className="stock__size-oos-text">OOS</strong>
                  ) : (
                    <strong>{count}</strong>
                  )}
                </span>
              );
            })}
          </div>
        );
      },
    },
    {
      key: 'totalStock',
      label: 'Total Stock',
      align: 'center',
      sortable: true,
      render: (val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <Badge variant={row.stockStatus.color} size="sm" dot>
            {val} pairs
          </Badge>
          <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
            {row.stockStatus.label}
          </span>
        </div>
      ),
    },
    {
      key: 'costValue',
      label: 'Inventory Value',
      align: 'right',
      render: (_, row) => (
        <div>
          <strong>{formatCurrency(row.totalStock * (row.costPrice || row.sellingPrice || 0))}</strong>
          <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
            @{formatCurrency(row.costPrice || row.sellingPrice || 0)}/pr
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '120px',
      render: (_, row) => (
        <div className="stock__table-actions">
          <button
            className="stock__action-icon-btn stock__action-icon-btn--add"
            onClick={() => openStockModal(row, 'in')}
            title="Stock In (+)"
          >
            <Plus size={15} />
          </button>
          <button
            className="stock__action-icon-btn stock__action-icon-btn--sub"
            onClick={() => openStockModal(row, 'out')}
            title="Stock Out (-)"
          >
            <Minus size={15} />
          </button>
          <button
            className="stock__action-icon-btn"
            onClick={() => setBarcodePrintProduct(row)}
            title="Print Barcode Label"
          >
            <Printer size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="stock page-enter">
      {/* KPI Stats Overview */}
      <div className="stock__stats-grid">
        <Card padding="sm" className="stock__stat-card">
          <div className="stock__stat-icon" style={{ background: 'rgba(124, 106, 255, 0.15)', color: 'var(--color-accent-primary)' }}>
            <Boxes size={22} />
          </div>
          <div>
            <div className="stock__stat-value">{summaryStats.totalPairs}</div>
            <div className="stock__stat-label">Total Pairs in Inventory</div>
          </div>
        </Card>

        <Card padding="sm" className="stock__stat-card">
          <div className="stock__stat-icon" style={{ background: 'rgba(255, 184, 0, 0.15)', color: 'var(--color-warning)' }}>
            <AlertTriangle size={22} />
          </div>
          <div>
            <div className="stock__stat-value" style={{ color: 'var(--color-warning)' }}>{summaryStats.lowStock}</div>
            <div className="stock__stat-label">Low Stock Styles (≤ 5 pairs)</div>
          </div>
        </Card>

        <Card padding="sm" className="stock__stat-card">
          <div className="stock__stat-icon" style={{ background: 'rgba(255, 71, 87, 0.15)', color: 'var(--color-danger)' }}>
            <PackageX size={22} />
          </div>
          <div>
            <div className="stock__stat-value" style={{ color: 'var(--color-danger)' }}>{summaryStats.outOfStock}</div>
            <div className="stock__stat-label">Out of Stock Styles</div>
          </div>
        </Card>

        <Card padding="sm" className="stock__stat-card">
          <div className="stock__stat-icon" style={{ background: 'rgba(0, 212, 170, 0.15)', color: 'var(--color-accent-secondary)' }}>
            <TrendingDown size={22} />
          </div>
          <div>
            <div className="stock__stat-value" style={{ color: 'var(--color-accent-secondary)' }}>{formatCurrency(summaryStats.totalValue)}</div>
            <div className="stock__stat-label">Total Stock Valuation</div>
          </div>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="stock__toolbar">
        <div className="stock__toolbar-left">
          <Input
            placeholder="Search footwear style, brand, SKU..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="stock__filter-chips">
            <button
              className={`stock__filter-btn ${!filterStatus ? 'stock__filter-btn--active' : ''}`}
              onClick={() => setFilterStatus('')}
            >
              All Styles ({productStockData.length})
            </button>
            <button
              className={`stock__filter-btn stock__filter-btn--warn ${filterStatus === 'warning' ? 'stock__filter-btn--active' : ''}`}
              onClick={() => setFilterStatus('warning')}
            >
              Low Stock ({summaryStats.lowStock})
            </button>
            <button
              className={`stock__filter-btn stock__filter-btn--danger ${filterStatus === 'danger' ? 'stock__filter-btn--active' : ''}`}
              onClick={() => setFilterStatus('danger')}
            >
              Out of Stock ({summaryStats.outOfStock})
            </button>
          </div>
        </div>
      </div>

      {/* Stock Matrix Table */}
      <DataTable
        columns={columns}
        data={filtered}
        emptyMessage="No footwear styles matching your stock filters."
      />

      {/* Stock In / Out Adjustment Modal */}
      <Modal
        isOpen={!!stockModal}
        onClose={() => setStockModal(null)}
        title={stockModal?.action === 'in' ? `Stock In: ${stockModal?.product.name}` : `Stock Out: ${stockModal?.product.name}`}
        size="sm"
      >
        <div className="modal__form">
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            {stockModal?.action === 'in'
              ? 'Receive new pairs from supplier into inventory.'
              : 'Write off damaged, lost, or returned pairs from inventory.'}
          </p>

          <div className="modal__form-row">
            <Input
              label="Select Shoe Size *"
              type="select"
              value={stockForm.size}
              onChange={(e) => setStockForm(prev => ({ ...prev, size: e.target.value }))}
            >
              {getProductSizes(stockModal?.product).map(sz => {
                const qty = stockModal?.product.activeSizes?.[sz] || 0;
                return (
                  <option key={sz} value={sz}>
                    Size {sz} (Current: {qty} prs){qty === 0 ? ' — OOS' : ''}
                  </option>
                );
              })}
            </Input>

            <Input
              label={stockModal?.action === 'in' ? 'Quantity to Add *' : 'Quantity to Deduct *'}
              type="number"
              min="1"
              value={stockForm.quantity}
              onChange={(e) => setStockForm(prev => ({ ...prev, quantity: e.target.value }))}
              placeholder="e.g. 5"
              autoFocus
            />
          </div>

          <div className="modal__form-actions">
            <Button variant="ghost" onClick={() => setStockModal(null)}>Cancel</Button>
            <Button
              variant={stockModal?.action === 'in' ? 'primary' : 'danger'}
              onClick={handleStockUpdate}
            >
              {stockModal?.action === 'in' ? 'Confirm Stock In' : 'Confirm Stock Out'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Barcode Label Print Modal */}
      <Modal
        isOpen={!!barcodePrintProduct}
        onClose={() => setBarcodePrintProduct(null)}
        title={`Print Barcode Label — ${barcodePrintProduct?.name}`}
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
    </div>
  );
}
