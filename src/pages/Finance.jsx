import './Finance.css';
import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Card, { StatCard } from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import DataTable from '../components/common/DataTable';
import { DollarSign, TrendingUp, TrendingDown, CreditCard, Plus, Trash2 } from 'lucide-react';
import { formatCurrency, formatDate, EXPENSE_CATEGORIES } from '../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

export default function Finance() {
  const { sales, expenses, addExpense, deleteExpense } = useApp();
  const [expenseModal, setExpenseModal] = useState(false);
  const [form, setForm] = useState({ category: '', amount: '', description: '', date: '' });

  const stats = useMemo(() => {
    const totalRevenue = sales.reduce((s, sale) => s + sale.total, 0);
    const totalCost = sales.reduce((s, sale) => s + sale.items.reduce((is, i) => is + (i.price * i.quantity), 0), 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const profit = totalRevenue - totalExpenses;
    return { totalRevenue, totalExpenses, profit };
  }, [sales, expenses]);

  const expenseByCategory = useMemo(() => {
    const map = {};
    expenses.forEach(e => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return Object.entries(map).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!form.category || !form.amount) { toast.error('Fill category & amount'); return; }
    addExpense({ ...form, amount: parseFloat(form.amount) });
    toast.success('Expense added');
    setExpenseModal(false);
    setForm({ category: '', amount: '', description: '', date: '' });
  };

  const expenseColumns = [
    { key: 'category', label: 'Category', render: (val) => <Badge variant="default" size="sm">{val}</Badge> },
    { key: 'description', label: 'Description' },
    { key: 'amount', label: 'Amount', align: 'right', render: (val) => <strong>{formatCurrency(val)}</strong> },
    { key: 'date', label: 'Date', render: (val) => formatDate(val) },
    { key: 'actions', label: '', width: '50px', render: (_, row) => (
      <button
        className="products__action-btn products__action-btn--danger"
        onClick={async () => {
          const id = row._id || row.id;
          if (!id) {
            toast.error('Cannot delete: missing record id');
            return;
          }
          await deleteExpense(id);
          toast.success('Deleted');
        }}
      >
        <Trash2 size={16} />
      </button>
    )},
  ];

  return (
    <div className="finance page-enter">
      <div className="finance__stats">
        <StatCard icon={DollarSign} label="Total Revenue" value={formatCurrency(stats.totalRevenue)} color="success" />
        <StatCard icon={TrendingDown} label="Total Expenses" value={formatCurrency(stats.totalExpenses)} color="danger" />
        <StatCard icon={TrendingUp} label="Net Profit" value={formatCurrency(stats.profit)} color={stats.profit >= 0 ? 'secondary' : 'danger'} />
      </div>

      {/* Expense by category chart */}
      <Card padding="md">
        <div className="dashboard__chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Expenses by Category</h3>
          <Button icon={Plus} size="sm" onClick={() => setExpenseModal(true)}>Add Expense</Button>
        </div>
        {expenseByCategory.length > 0 ? (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={expenseByCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" stroke="var(--color-text-tertiary)" fontSize={12} />
              <YAxis stroke="var(--color-text-tertiary)" fontSize={12} tickFormatter={v => `₹${v / 1000}k`} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Bar dataKey="amount" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="dashboard__chart-empty">No expenses recorded yet</p>
        )}
      </Card>

      {/* Expense Table */}
      <DataTable columns={expenseColumns} data={expenses} emptyMessage="No expenses recorded" />

      <Modal isOpen={expenseModal} onClose={() => setExpenseModal(false)} title="Add Expense" size="sm">
        <form className="modal__form" onSubmit={handleAddExpense}>
          <Input label="Category *" type="select" value={form.category} onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}>
            <option value="">Select</option>
            {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </Input>
          <Input label="Amount *" type="number" value={form.amount} onChange={(e) => setForm(prev => ({ ...prev, amount: e.target.value }))} placeholder="₹0" />
          <Input label="Description" value={form.description} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} placeholder="What for?" />
          <Input label="Date" type="date" value={form.date} onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))} />
          <div className="modal__form-actions">
            <Button type="button" variant="ghost" onClick={() => setExpenseModal(false)}>Cancel</Button>
            <Button type="submit">Add Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
