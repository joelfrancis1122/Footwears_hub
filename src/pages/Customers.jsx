import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Card, { StatCard } from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import {
  Plus,
  Search,
  Trash2,
  Edit,
  UserCheck,
  Users,
  TrendingUp,
  ShoppingBag,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Customers() {
  const { customers, sales, addCustomer, updateCustomer, deleteCustomer } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });

  const filtered = useMemo(() => {
    return customers.filter(c => {
      const matchSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.phone && c.phone.includes(search)) ||
        (c.email && c.email.toLowerCase().includes(search.toLowerCase()));
      return matchSearch;
    });
  }, [customers, search]);

  const stats = useMemo(() => {
    const totalCustomers = customers.length;
    const totalRevenue = customers.reduce((sum, c) => sum + (c.totalSpend || 0), 0);
    const avgSpend = totalCustomers > 0 ? totalRevenue / totalCustomers : 0;

    return {
      totalCustomers,
      totalRevenue,
      avgSpend,
    };
  }, [customers]);

  const openAdd = () => {
    setEditItem(null);
    setForm({ name: '', phone: '', email: '', address: '' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      name: item.name,
      phone: item.phone || '',
      email: item.email || '',
      address: item.address || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Customer name is required');
      return;
    }

    if (editItem) {
      updateCustomer({
        ...editItem,
        ...form,
      });
      toast.success('Customer profile updated');
    } else {
      addCustomer({
        ...form,
        totalSpend: 0,
        visitCount: 0,
      });
      toast.success('Customer registered successfully');
    }
    setModalOpen(false);
  };

  const handleDeleteClick = (item) => {
    setDeleteTarget(item);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteCustomer(deleteTarget.id || deleteTarget._id, deleteTarget.name);
    toast.success('Customer profile removed');
    setDeleteTarget(null);
  };

  const customerSales = useMemo(() => {
    if (!historyCustomer) return [];
    const custId = historyCustomer.id || historyCustomer._id;
    return sales.filter(s => s.customerId === custId);
  }, [historyCustomer, sales]);

  const columns = [
    {
      key: 'name',
      label: 'Customer Name',
      sortable: true,
      render: (val, row) => {
        const custId = row.id || row._id;
        const customerSales = sales.filter(s => s.customerId === custId);
        const paymentModes = Array.from(new Set(customerSales.map(s => s.paymentMode).filter(Boolean)));
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div>
              <strong style={{ display: 'block', color: 'var(--color-text-primary)' }}>{val}</strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>{row.phone || 'No phone number'}</span>
                {paymentModes.map(mode => (
                  <Badge 
                    key={mode} 
                    variant={mode === 'Cash' ? 'success' : mode === 'UPI' ? 'primary' : mode === 'Card' ? 'info' : 'default'} 
                    size="sm"
                  >
                    {mode}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'email',
      label: 'Email',
      render: (val) => val || <span style={{ color: 'var(--color-text-tertiary)', fontStyle: 'italic' }}>N/A</span>,
    },
    {
      key: 'address',
      label: 'Address',
      render: (val) => (
        <span style={{ fontSize: 12, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {val || <span style={{ color: 'var(--color-text-tertiary)', fontStyle: 'italic' }}>N/A</span>}
        </span>
      ),
    },
    {
      key: 'totalSpend',
      label: 'Total Spend',
      align: 'right',
      sortable: true,
      render: (val) => <strong>{formatCurrency(val || 0)}</strong>,
    },
    {
      key: 'visitCount',
      label: 'Visits',
      align: 'center',
      render: (val) => <Badge variant="default" size="sm">{val || 0} bills</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '120px',
      render: (_, row) => (
        <div className="products__cell-actions">
          <button
            className="products__action-btn"
            onClick={() => setHistoryCustomer(row)}
            title="Purchase History"
          >
            <UserCheck size={16} />
          </button>
          <button
            className="products__action-btn"
            onClick={() => openEdit(row)}
            title="Edit Customer"
          >
            <Edit size={16} />
          </button>
          <button
            className="products__action-btn products__action-btn--danger"
            onClick={() => handleDeleteClick(row)}
            title="Delete Customer"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="generic-page page-enter">
      {/* Customer KPIs */}
      <div className="generic-page__stats">
        <StatCard
          icon={Users}
          label="Total Registered"
          value={stats.totalCustomers}
          color="primary"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Customer spend"
          value={formatCurrency(stats.totalRevenue)}
          color="secondary"
        />
      </div>

      {/* Toolbar */}
      <div className="generic-page__toolbar">
        <div style={{ display: 'flex', gap: 'var(--space-3)', flex: 1, flexWrap: 'wrap' }}>
          <Input
            placeholder="Search by customer name, phone, email..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Button icon={Plus} onClick={openAdd}>Register Customer</Button>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filtered}
        emptyMessage="No customers found. Click 'Register Customer' to add your first customer!"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editItem ? 'Edit Customer Profile' : 'Register New Customer'}
        size="md"
      >
        <form className="modal__form" onSubmit={handleSubmit}>
          <Input
            label="Customer Full Name *"
            value={form.name}
            onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Ramesh Patel"
            required
          />

          <div className="modal__form-row">
            <Input
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="+91 9876543210"
            />
            <Input
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="customer@email.com"
            />
          </div>

          <Input
            label="Address / Delivery Location"
            type="textarea"
            value={form.address}
            onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
            placeholder="Address..."
          />

          <div className="modal__form-actions">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editItem ? 'Update Customer' : 'Register Customer'}</Button>
          </div>
        </form>
      </Modal>

      {/* Customer Purchase History Modal */}
      <Modal
        isOpen={!!historyCustomer}
        onClose={() => setHistoryCustomer(null)}
        title={historyCustomer ? `Purchase History — ${historyCustomer.name}` : ''}
        size="lg"
      >
        {historyCustomer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--color-bg-glass)', borderRadius: 'var(--border-radius-md)' }}>
              <div>
                <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>Total Orders</span>
                <div style={{ fontWeight: 700, color: 'var(--color-accent-primary)' }}>{historyCustomer.visitCount || 0} visits</div>
              </div>
              <div>
                <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>Lifetime Spend</span>
                <div style={{ fontWeight: 700, color: 'var(--color-accent-secondary)' }}>{formatCurrency(historyCustomer.totalSpend || 0)}</div>
              </div>
            </div>

            <h4>Past Purchases ({customerSales.length})</h4>
            {customerSales.length > 0 ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="data-table__th">Invoice</th>
                    <th className="data-table__th">Date</th>
                    <th className="data-table__th">Items</th>
                    <th className="data-table__th data-table__th--right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {customerSales.map(s => (
                    <tr key={s.id || s._id} className="data-table__row">
                      <td className="data-table__td" style={{ fontWeight: 600, color: 'var(--color-accent-primary)' }}>{s.invoiceNumber}</td>
                      <td className="data-table__td">{formatDateTime(s.createdAt)}</td>
                      <td className="data-table__td">{s.items.map(i => `${i.productName} (Sz ${i.size})`).join(', ')}</td>
                      <td className="data-table__td data-table__td--right"><strong>{formatCurrency(s.total)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p style={{ textAlign: 'center', color: 'var(--color-text-tertiary)', padding: 24 }}>No purchase history recorded for this customer yet.</p>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Customer Profile"
        size="sm"
      >
        <div style={{ padding: '8px 0' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-text-primary)', marginBottom: '16px' }}>
            Are you sure you want to delete the profile of <strong>{deleteTarget?.name}</strong>?
          </p>
          <div className="modal__form-actions" style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon={Trash2} onClick={confirmDelete}>
              Delete Customer
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
