import './GenericPage.css';
import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import { Plus, Trash2, Edit } from 'lucide-react';
import { formatDate, CATEGORIES } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Discounts() {
  const { discounts, addDiscount, updateDiscount, deleteDiscount } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', type: 'percentage', value: '', appliesTo: 'all', category: '', startDate: '', endDate: '', status: 'active' });

  const openAdd = () => { setEditItem(null); setForm({ name: '', type: 'percentage', value: '', appliesTo: 'all', category: '', startDate: '', endDate: '', status: 'active' }); setModalOpen(true); };
  const openEdit = (item) => { setEditItem(item); setForm({ ...item }); setModalOpen(true); };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.value) { toast.error('Fill name & value'); return; }
    const data = { ...form, value: parseFloat(form.value) };
    if (editItem) { updateDiscount({ ...editItem, ...data }); toast.success('Updated'); }
    else { addDiscount(data); toast.success('Discount created'); }
    setModalOpen(false);
  };

  const columns = [
    { key: 'name', label: 'Discount', render: (val) => <strong>{val}</strong> },
    { key: 'type', label: 'Type', render: (val) => <Badge variant="primary" size="sm">{val === 'percentage' ? 'Percentage' : 'Flat'}</Badge> },
    { key: 'value', label: 'Value', render: (val, row) => row.type === 'percentage' ? `${val}%` : `₹${val}` },
    { key: 'appliesTo', label: 'Applies To', render: (val, row) => val === 'all' ? 'All Products' : row.category },
    { key: 'startDate', label: 'Valid From', render: (val) => val ? formatDate(val) : '—' },
    { key: 'endDate', label: 'Valid Until', render: (val) => val ? formatDate(val) : '—' },
    { key: 'status', label: 'Status', render: (val) => <Badge variant={val === 'active' ? 'success' : 'default'} size="sm" dot>{val}</Badge> },
    { key: 'actions', label: '', width: '100px', render: (_, row) => (
      <div className="products__cell-actions">
        <button className="products__action-btn" onClick={() => openEdit(row)}><Edit size={16} /></button>
        <button className="products__action-btn products__action-btn--danger" onClick={() => { deleteDiscount(row._id || row.id, row.name); toast.success('Deleted'); }}><Trash2 size={16} /></button>
      </div>
    )},
  ];

  return (
    <div className="generic-page page-enter">
      <div className="generic-page__toolbar">
        <div />
        <Button icon={Plus} onClick={openAdd}>Create Discount</Button>
      </div>
      <DataTable columns={columns} data={discounts} emptyMessage="No discounts yet" />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Discount' : 'Create Discount'} size="md">
        <form className="modal__form" onSubmit={handleSubmit}>
          <Input label="Discount Name *" value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} placeholder="e.g. Summer Sale" />
          <div className="modal__form-row">
            <Input label="Type" type="select" value={form.type} onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value }))}>
              <option value="percentage">Percentage (%)</option>
              <option value="flat">Flat (₹)</option>
            </Input>
            <Input label="Value *" type="number" value={form.value} onChange={(e) => setForm(prev => ({ ...prev, value: e.target.value }))} placeholder={form.type === 'percentage' ? '10' : '500'} />
          </div>
          <div className="modal__form-row">
            <Input label="Applies To" type="select" value={form.appliesTo} onChange={(e) => setForm(prev => ({ ...prev, appliesTo: e.target.value }))}>
              <option value="all">All Products</option>
              <option value="category">Specific Category</option>
            </Input>
            {form.appliesTo === 'category' && (
              <Input label="Category" type="select" value={form.category} onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}>
                <option value="">Select</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </Input>
            )}
          </div>
          <div className="modal__form-row">
            <Input label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm(prev => ({ ...prev, startDate: e.target.value }))} />
            <Input label="End Date" type="date" value={form.endDate} onChange={(e) => setForm(prev => ({ ...prev, endDate: e.target.value }))} />
          </div>
          <div className="modal__form-actions">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editItem ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
