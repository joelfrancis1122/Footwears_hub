import './Dashboard.css';
import { useApp } from '../context/AppContext';
import { useMemo } from 'react';
import { StatCard } from '../components/common/Card';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  AlertTriangle,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Users,
  Plus,
  ArrowRight,
  ShoppingBag,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { formatCurrency, formatDateTime, getProductStockStatus, timeAgo } from '../utils/helpers';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const CHART_COLORS = ['#7c6aff', '#00d4aa', '#f59e0b', '#ef4444', '#3b82f6', '#a78bfa'];

export default function Dashboard() {
  const { products, sales, customers, expenses, activities, returns, settings } = useApp();
  const navigate = useNavigate();

  // ---- Computed Stats ----
  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => {
      return sum + Object.values(p.sizes || {}).reduce((a, b) => a + b, 0);
    }, 0);

    const lowStockProducts = products.filter(p => {
      const status = getProductStockStatus(p, settings);
      return status.color === 'warning';
    });

    const outOfStock = products.filter(p => {
      const status = getProductStockStatus(p, settings);
      return status.color === 'danger';
    });

    const today = new Date().toISOString().slice(0, 10);
    const todaySales = sales.filter(s => s.createdAt.slice(0, 10) === today);
    const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);

    const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalProfit = totalRevenue - totalExpenses;

    return {
      totalProducts,
      totalStock,
      lowStockCount: lowStockProducts.length,
      lowStockProducts: [...outOfStock, ...lowStockProducts],
      outOfStockCount: outOfStock.length,
      todaySalesCount: todaySales.length,
      todayRevenue,
      totalRevenue,
      totalExpenses,
      totalProfit,
      totalCustomers: customers.length,
    };
  }, [products, sales, customers, expenses, settings]);

  // ---- Sales chart data (last 7 days) ----
  const salesChartData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().slice(0, 10);
      const daySales = sales.filter(s => s.createdAt.slice(0, 10) === dateStr);
      days.push({
        date: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
        revenue: daySales.reduce((sum, s) => sum + s.total, 0),
        orders: daySales.length,
      });
    }
    return days;
  }, [sales]);

  // ---- Category distribution ----
  const categoryData = useMemo(() => {
    const map = {};
    products.forEach(p => {
      map[p.category] = (map[p.category] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [products]);

  // ---- Top selling products ----
  const topProducts = useMemo(() => {
    const productSales = {};
    sales.forEach(sale => {
      sale.items.forEach(item => {
        productSales[item.productName] = (productSales[item.productName] || 0) + item.quantity;
      });
    });
    return Object.entries(productSales)
      .map(([name, qty]) => ({ name, quantity: qty }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [sales]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="dashboard__chart-tooltip">
          <p className="dashboard__chart-tooltip-label">{label}</p>
          {payload.map((entry, i) => (
            <p key={i} style={{ color: entry.color }}>
              {entry.name === 'revenue' ? formatCurrency(entry.value) : `${entry.value} orders`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="dashboard page-enter">
      {/* Quick Actions */}
      <div className="dashboard__actions">
        <Button icon={Plus} onClick={() => navigate('/products/new')}>Add Product</Button>
        <Button icon={ShoppingCart} variant="secondary" onClick={() => navigate('/sales/new')}>New Sale</Button>
        <Button icon={Package} variant="ghost" onClick={() => navigate('/stock')}>Manage Stock</Button>
      </div>

      {/* KPI Cards */}
      <div className="dashboard__stats">
        <StatCard
          icon={Package}
          label="Total Products"
          value={stats.totalProducts}
          subValue={`${stats.totalStock} pairs in stock`}
          color="primary"
          tooltip="Total number of unique shoe styles in database"
        />
        <StatCard
          icon={AlertTriangle}
          label="Low Stock Alerts"
          value={stats.lowStockCount}
          subValue={`${stats.outOfStockCount} out of stock`}
          color="warning"
          tooltip="Number of shoe styles that are low on stock or completely out of stock"
        />
        <StatCard
          icon={ShoppingBag}
          label="Today's Sales"
          value={stats.todaySalesCount}
          subValue={formatCurrency(stats.todayRevenue)}
          color="success"
          tooltip="Number of invoices created today, and the total revenue made today"
        />
        <StatCard
          icon={DollarSign}
          label="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          color="info"
          tooltip="Total cumulative money made from all invoices sold in the store"
        />
        <StatCard
          icon={TrendingUp}
          label="Net Profit"
          value={formatCurrency(stats.totalProfit)}
          subValue={`Expenses: ${formatCurrency(stats.totalExpenses)}`}
          color={stats.totalProfit >= 0 ? 'secondary' : 'danger'}
          tooltip="Take-home earnings: Total Revenue minus Total operating Expenses (Rent, Salaries, Electricity, etc.)"
        />
      </div>

      {/* Charts Row */}
      <div className="dashboard__charts">
        {/* Revenue Chart */}
        <Card className="dashboard__chart-card" padding="md">
          <div className="dashboard__chart-header">
            <h3>Revenue (Last 7 Days)</h3>
          </div>
          <div className="dashboard__chart-body">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={salesChartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c6aff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c6aff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="var(--color-text-tertiary)" fontSize={12} />
                <YAxis stroke="var(--color-text-tertiary)" fontSize={12} tickFormatter={(v) => `₹${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" stroke="#7c6aff" strokeWidth={2} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Category Distribution */}
        <Card className="dashboard__chart-card" padding="md">
          <div className="dashboard__chart-header">
            <h3>Category Distribution</h3>
          </div>
          <div className="dashboard__chart-body dashboard__chart-body--center">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="dashboard__chart-empty">No products yet</p>
            )}
            <div className="dashboard__chart-legend">
              {categoryData.map((item, index) => (
                <div key={item.name} className="dashboard__chart-legend-item">
                  <span
                    className="dashboard__chart-legend-dot"
                    style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                  />
                  <span>{item.name}</span>
                  <span className="dashboard__chart-legend-value">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="dashboard__bottom">
        {/* Top Products */}
        <Card className="dashboard__panel" padding="md">
          <div className="dashboard__panel-header">
            <h3>Top Selling Products</h3>
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/products')}>
              View All
            </Button>
          </div>
          {topProducts.length > 0 ? (
            <div className="dashboard__panel-chart">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" stroke="var(--color-text-tertiary)" fontSize={12} />
                  <YAxis type="category" dataKey="name" stroke="var(--color-text-tertiary)" fontSize={11} width={120} />
                  <Tooltip />
                  <Bar dataKey="quantity" fill="#00d4aa" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dashboard__chart-empty">No sales data yet</p>
          )}
        </Card>

        {/* Low Stock Alerts */}
        <Card className="dashboard__panel" padding="md">
          <div className="dashboard__panel-header">
            <h3>Low Stock Alerts</h3>
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/products')}>
              View All
            </Button>
          </div>
          <div className="dashboard__alerts">
            {stats.lowStockProducts.length === 0 ? (
              <p className="dashboard__alerts-empty">All products well stocked 🎉</p>
            ) : (
              stats.lowStockProducts.slice(0, 5).map(product => {
                const stock = Object.values(product.sizes || {}).reduce((a, b) => a + b, 0);
                const status = getProductStockStatus(product, settings);
                return (
                  <div key={product.id || product._id} className="dashboard__alert-item" onClick={() => navigate('/products')}>
                    <div className="dashboard__alert-info">
                      <span className="dashboard__alert-name">{product.name}</span>
                      <span className="dashboard__alert-brand">{product.brand}</span>
                    </div>
                    <Badge variant={status.color} size="sm" dot>
                      {stock} left
                    </Badge>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Recent Activity */}
        <Card className="dashboard__panel" padding="md">
          <div className="dashboard__panel-header">
            <h3>Recent Activity</h3>
          </div>
          <div className="dashboard__activity-feed">
            {activities.length === 0 && sales.length === 0 ? (
              <p className="dashboard__alerts-empty">No activity yet</p>
            ) : (
              [...activities.slice(0, 3), ...sales.slice(0, 3)]
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .slice(0, 6)
                .map((item, i) => {
                  const isSale = item.invoiceNumber;
                  return (
                    <div key={item.id || i} className="dashboard__activity-item">
                      <div className={`dashboard__activity-dot dashboard__activity-dot--${isSale ? 'success' : item.type || 'default'}`} />
                      <div className="dashboard__activity-content">
                        <span className="dashboard__activity-text">
                          {isSale
                            ? `Sale ${item.invoiceNumber} — ${formatCurrency(item.total)}`
                            : item.message
                          }
                        </span>
                        <span className="dashboard__activity-time">{timeAgo(item.createdAt)}</span>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
