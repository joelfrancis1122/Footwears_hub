import './GenericPage.css';
import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import { Search, Plus, Edit, Trash2 } from 'lucide-react';
import { formatCurrency } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Suppliers() {
  const { suppliers, addSupplier, updateSupplier, deleteSupplier } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);
  const [form, setForm] = useState({ name: '', contact: '', email: '', address: '', brandsSupplied: [] });
  const [brandInput, setBrandInput] = useState('');

  const filtered = useMemo(() => {
    if (!search) return suppliers;
    const s = search.toLowerCase();
    return suppliers.filter(c => (c.name || '').toLowerCase().includes(s) || (c.contact || '').includes(s));
  }, [suppliers, search]);

  const openAdd = () => {
    setEditItem(null);
    setForm({ name: '', contact: '', email: '', address: '', brandsSupplied: [] });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      name: item.name || '',
      contact: item.contact || '',
      email: item.email || '',
      address: item.address || '',
      brandsSupplied: item.brandsSupplied || [],
    });
    setModalOpen(true);
  };

  const addBrand = () => {
    if (brandInput.trim() && !form.brandsSupplied.includes(brandInput.trim())) {
      setForm(prev => ({ ...prev, brandsSupplied: [...prev.brandsSupplied, brandInput.trim()] }));
      setBrandInput('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Supplier company name is required');
      return;
    }
    if (editItem) {
      await updateSupplier({ ...editItem, ...form });
      toast.success('Supplier updated in MongoDB');
    } else {
      await addSupplier(form);
      toast.success('Supplier created in MongoDB');
    }
    setModalOpen(false);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmItem) return;
    const id = deleteConfirmItem._id || deleteConfirmItem.id;
    await deleteSupplier(id, deleteConfirmItem.name);
    toast.success(`Supplier "${deleteConfirmItem.name}" deleted from MongoDB!`);
    setDeleteConfirmItem(null);
  };

  const columns = [
    { key: 'name', label: 'Supplier', render: (val) => <strong>{val}</strong> },
    { key: 'contact', label: 'Phone' },
    { key: 'email', label: 'Email' },
    {
      key: 'brandsSupplied',
      label: 'Brands Supplied',
      render: (val) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {(val || []).map(b => <Badge key={b} variant="primary" size="sm">{b}</Badge>)}
        </div>
      ),
    },
    {
      key: 'actions',
      label: '',
      width: '100px',
      render: (_, row) => (
        <div className="products__cell-actions">
          <button
            type="button"
            className="products__action-btn"
            onClick={() => openEdit(row)}
            title="Edit Supplier"
          >
            <Edit size={16} />
          </button>
          <button
            type="button"
            className="products__action-btn products__action-btn--danger"
            onClick={() => setDeleteConfirmItem(row)}
            title="Delete Supplier"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="generic-page page-enter">
      <div className="generic-page__toolbar">
        <Input
          placeholder="Search suppliers..."
          icon={Search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button icon={Plus} onClick={openAdd}>Add Supplier</Button>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        emptyMessage="No suppliers registered yet. Click 'Add Supplier' to register a new vendor!"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editItem ? 'Edit Supplier' : 'Add New Supplier'}
        size="md"
      >
        <form className="modal__form" onSubmit={handleSubmit}>
          <Input
            label="Company / Vendor Name *"
            value={form.name}
            onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Metro Footwear Distributors"
            required
          />
          <div className="modal__form-row">
            <Input
              label="Contact Phone"
              value={form.contact}
              onChange={(e) => setForm(prev => ({ ...prev, contact: e.target.value }))}
              placeholder="+91 9876543210"
            />
            <Input
              label="Email Address"
              value={form.email}
              onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="vendor@company.com"
            />
          </div>
          <Input
            label="Business Address"
            type="textarea"
            value={form.address}
            onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
            placeholder="Warehouse address, GST number..."
          />
          <div className="products__colors-field">
            <label className="input-group__label">Brands Supplied</label>
            <div className="products__colors-input-row">
              <input
                className="input-group__input"
                value={brandInput}
                onChange={(e) => setBrandInput(e.target.value)}
                placeholder="e.g. Nike, Adidas, Puma..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addBrand();
                  }
                }}
              />
              <Button type="button" size="sm" variant="secondary" onClick={addBrand}>
                Add Brand
              </Button>
            </div>
            <div className="products__colors-list">
              {form.brandsSupplied.map(b => (
                <Badge key={b} variant="primary" size="sm">
                  {b}{' '}
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, brandsSupplied: prev.brandsSupplied.filter(x => x !== b) }))}
                    className="products__color-remove"
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
          </div>
          <div className="modal__form-actions">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editItem ? 'Update Supplier' : 'Save Supplier'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirmItem}
        onClose={() => setDeleteConfirmItem(null)}
        title="Delete Supplier"
        size="sm"
      >
        <div style={{ padding: '8px 0' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-text-primary)', marginBottom: '16px' }}>
            Are you sure you want to delete supplier <strong>{deleteConfirmItem?.name}</strong> from MongoDB?
          </p>
          <div className="modal__form-actions" style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
            <Button type="button" variant="ghost" onClick={() => setDeleteConfirmItem(null)}>
              Cancel
            </Button>
            <Button type="button" variant="danger" icon={Trash2} onClick={confirmDelete}>
              Delete Supplier
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
