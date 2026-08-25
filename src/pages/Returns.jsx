import './GenericPage.css';
import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import { Search, RotateCcw } from 'lucide-react';
import { formatCurrency, formatDateTime, PAYMENT_MODES } from '../utils/helpers';
import toast from 'react-hot-toast';

const RETURN_REASONS = ['Defective', 'Wrong Size', 'Customer Changed Mind', 'Damaged', 'Other'];
const REFUND_METHODS = ['Cash', 'UPI', 'Card', 'Store Credit'];

function getReturnedQtyForItem(returns, saleId, productId, size) {
  return returns
    .filter(r => r.saleId === saleId)
    .flatMap(r => r.items)
    .filter(i => i.productId === productId && i.size === size)
    .reduce((sum, i) => sum + i.quantity, 0);
}

export default function Returns() {
  const { returns, sales, addReturn } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState('');
  const [returnItems, setReturnItems] = useState([]);
  const [reason, setReason] = useState('');
  const [refundMethod, setRefundMethod] = useState('Cash');
  const [processing, setProcessing] = useState(false);

  const filtered = useMemo(() => {
    if (!search) return returns;
    const s = search.toLowerCase();
    return returns.filter(r =>
      (r.invoiceNumber || '').toLowerCase().includes(s) ||
      (r.refundInvoiceNumber || '').toLowerCase().includes(s)
    );
  }, [returns, search]);

  const sale = sales.find(s => s.id === selectedSale || s._id === selectedSale);

  const returnableItems = useMemo(() => {
    if (!sale) return [];
    return sale.items.map(item => {
      const returnedQty = getReturnedQtyForItem(returns, selectedSale, item.productId, item.size);
      const remainingQty = item.quantity - returnedQty;
      return { ...item, returnedQty, remainingQty };
    }).filter(item => item.remainingQty > 0);
  }, [sale, returns, selectedSale]);

  const refundAmount = useMemo(() => {
    return returnItems.reduce((s, i) => s + (i.price * i.quantity), 0);
  }, [returnItems]);

  const toggleReturnItem = (item) => {
    const exists = returnItems.find(ri => ri.productId === item.productId && ri.size === item.size);
    if (exists) {
      setReturnItems(prev => prev.filter(ri => !(ri.productId === item.productId && ri.size === item.size)));
    } else {
      setReturnItems(prev => [...prev, { ...item, quantity: item.remainingQty }]);
    }
  };

  const handleReturn = async () => {
    if (!selectedSale || returnItems.length === 0 || !reason) {
      toast.error('Select sale, items, and reason');
      return;
    }
    setProcessing(true);
    try {
      const result = await addReturn({
        saleId: selectedSale,
        invoiceNumber: sale?.invoiceNumber || '',
        items: returnItems,
        reason,
        refundMethod,
        refundAmount,
      });
      toast.success(`Refund ${result.refund?.invoiceNumber || ''} recorded — stock restocked & money returned`);
      setModalOpen(false);
      setSelectedSale('');
      setReturnItems([]);
      setReason('');
      setRefundMethod('Cash');
    } catch (err) {
      toast.error('Failed to process return');
    } finally {
      setProcessing(false);
    }
  };

  const columns = [
    { key: 'invoiceNumber', label: 'Original Invoice', render: (val) => <strong style={{ color: 'var(--color-accent-primary)' }}>{val}</strong> },
    { key: 'refundInvoiceNumber', label: 'Refund Invoice', render: (val) => val ? <Badge variant="warning" size="sm">{val}</Badge> : '—' },
    { key: 'items', label: 'Items', render: (items) => items.map(i => i.productName).join(', ') },
    { key: 'reason', label: 'Reason', render: (val) => <Badge variant="warning" size="sm">{val}</Badge> },
    { key: 'refundAmount', label: 'Refunded', align: 'right', render: (val) => <span style={{ color: 'var(--color-danger)' }}>-{formatCurrency(val)}</span> },
    { key: 'createdAt', label: 'Date', render: (val) => formatDateTime(val) },
  ];

  return (
    <div className="generic-page page-enter">
      <div className="generic-page__toolbar">
        <Input placeholder="Search returns..." icon={Search} value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button icon={RotateCcw} onClick={() => setModalOpen(true)}>Process Return</Button>
      </div>
      <DataTable columns={columns} data={filtered} emptyMessage="No returns yet" />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Process Return & Refund" size="lg">
        <div className="modal__form">
          <Input label="Select Sale / Invoice *" type="select" value={selectedSale} onChange={(e) => { setSelectedSale(e.target.value); setReturnItems([]); }}>
            <option value="">Select an invoice</option>
            {sales.filter(s => s.type !== 'refund').map(s => (
              <option key={s.id || s._id} value={s.id || s._id}>
                {s.invoiceNumber} — {s.customerName} ({formatCurrency(s.total)})
              </option>
            ))}
          </Input>
          {sale && (
            <>
              <div>
                <label className="input-group__label">Select items to return (click to select):</label>
                {returnableItems.length === 0 ? (
                  <p style={{ marginTop: 8, color: 'var(--color-text-tertiary)', fontSize: 13 }}>
                    All items from this invoice have already been returned.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                    {returnableItems.map((item, i) => {
                      const isSelected = returnItems.some(ri => ri.productId === item.productId && ri.size === item.size);
                      return (
                        <div
                          key={i}
                          onClick={() => toggleReturnItem(item)}
                          style={{
                            padding: '12px 16px',
                            background: isSelected ? 'var(--color-accent-primary-light)' : 'var(--color-bg-glass)',
                            border: `1px solid ${isSelected ? 'var(--color-accent-primary)' : 'var(--border-color)'}`,
                            borderRadius: 'var(--border-radius-md)',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            transition: 'all 150ms ease',
                          }}
                        >
                          <span>
                            {item.productName} — Size {item.size} × {item.remainingQty}
                            {item.returnedQty > 0 && (
                              <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--color-text-tertiary)' }}>
                                ({item.returnedQty} already returned)
                              </span>
                            )}
                          </span>
                          <span>{formatCurrency(item.price * item.remainingQty)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <Input label="Return Reason *" type="select" value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="">Select reason</option>
                {RETURN_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
              </Input>
              <Input label="Refund Method *" type="select" value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)}>
                {REFUND_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
              </Input>
              {returnItems.length > 0 && (
                <div style={{ padding: 16, background: 'var(--color-bg-glass)', borderRadius: 'var(--border-radius-md)' }}>
                  <strong style={{ color: 'var(--color-danger)' }}>Refund to customer: {formatCurrency(refundAmount)}</strong>
                  <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--color-text-tertiary)' }}>
                    A refund invoice will appear in POS Billing and today&apos;s revenue will be reduced automatically.
                  </p>
                </div>
              )}
            </>
          )}
          <div className="modal__form-actions">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleReturn} disabled={returnItems.length === 0 || processing} loading={processing}>
              Process Return & Refund
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
