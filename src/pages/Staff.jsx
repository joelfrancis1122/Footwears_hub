import './GenericPage.css';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import { Plus, Trash2, Edit } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';

const ROLES = ['Admin', 'Cashier', 'Sales Staff', 'Manager'];

export default function Staff() {
  const { staff, addStaff, updateStaff, deleteStaff } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', role: '', phone: '', salary: '', joiningDate: '' });

  const openAdd = () => { setEditItem(null); setForm({ name: '', role: '', phone: '', salary: '', joiningDate: '' }); setModalOpen(true); };
  const openEdit = (item) => { setEditItem(item); setForm({ ...item }); setModalOpen(true); };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.role) { toast.error('Name & role required'); return; }
    const data = { ...form, salary: parseFloat(form.salary) || 0 };
    if (editItem) { updateStaff({ ...editItem, ...data }); toast.success('Updated'); }
    else { addStaff(data); toast.success('Staff added'); }
    setModalOpen(false);
  };

  const columns = [
    { key: 'name', label: 'Name', render: (val) => <strong>{val}</strong> },
    { key: 'role', label: 'Role', render: (val) => <Badge variant="primary" size="sm">{val}</Badge> },
    { key: 'phone', label: 'Phone' },
    { key: 'salary', label: 'Salary', align: 'right', render: (val) => formatCurrency(val) },
    { key: 'joiningDate', label: 'Joined', render: (val) => val ? formatDate(val) : '—' },
    { key: 'status', label: 'Status', render: (val) => <Badge variant={val === 'active' ? 'success' : 'default'} size="sm" dot>{val}</Badge> },
    { key: 'actions', label: '', width: '100px', render: (_, row) => (
      <div className="products__cell-actions">
        <button className="products__action-btn" onClick={() => openEdit(row)}><Edit size={16} /></button>
        <button className="products__action-btn products__action-btn--danger" onClick={() => { deleteStaff(row.id, row.name); toast.success('Deleted'); }}><Trash2 size={16} /></button>
      </div>
    )},
  ];

  return (
    <div className="generic-page page-enter">
      <div className="generic-page__toolbar">
        <div />
        <Button icon={Plus} onClick={openAdd}>Add Staff</Button>
      </div>
      <DataTable columns={columns} data={staff} emptyMessage="No staff members yet" />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Staff' : 'Add Staff'} size="md">
        <form className="modal__form" onSubmit={handleSubmit}>
          <Input label="Name *" value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} placeholder="Staff name" />
          <div className="modal__form-row">
            <Input label="Role *" type="select" value={form.role} onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value }))}>
              <option value="">Select role</option>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </Input>
            <Input label="Phone" value={form.phone} onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))} placeholder="Phone" />
          </div>
          <div className="modal__form-row">
            <Input label="Monthly Salary" type="number" value={form.salary} onChange={(e) => setForm(prev => ({ ...prev, salary: e.target.value }))} placeholder="₹0" />
            <Input label="Joining Date" type="date" value={form.joiningDate} onChange={(e) => setForm(prev => ({ ...prev, joiningDate: e.target.value }))} />
          </div>
          <div className="modal__form-actions">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editItem ? 'Update' : 'Add Staff'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
