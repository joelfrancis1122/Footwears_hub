import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Card, { StatCard } from '../components/common/Card';
import Badge from '../components/common/Badge';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  ShoppingBag,
  Calendar,
  Flame,
  Clock,
  Layers,
  CreditCard,
} from 'lucide-react';
import { formatCurrency } from '../utils/helpers';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import './Analytics.css';

const PIE_COLORS = ['#7c6aff', '#00d4aa', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#8b5cf6'];

export default function Analytics() {
  const { sales, returns, products } = useApp();
  const [timeRange, setTimeRange] = useState('30'); // '7', '30', '365', 'all'

  // Filter sales based on time range
  const filteredSales = useMemo(() => {
    let result = [...sales];

    if (timeRange !== 'all') {
      const days = parseInt(timeRange, 10);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      result = result.filter(s => new Date(s.createdAt) >= cutoff);
    }

    return result;
  }, [sales, timeRange]);

  // Overall Performance KPIs
  const kpis = useMemo(() => {
    const totalRevenue = filteredSales.reduce((sum, s) => sum + s.total, 0);
    const totalOrders = filteredSales.length;

    let totalCost = 0;
    let totalUnits = 0;

    filteredSales.forEach(sale => {
      sale.items.forEach(item => {
        totalUnits += item.quantity;
        const matchingProduct = products.find(p => p.id === item.productId || p._id === item.productId);
        const unitCost = item.costPrice || matchingProduct?.costPrice || (item.price * 0.55);
        totalCost += unitCost * item.quantity;
      });
    });

    const grossProfit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : 0;
    const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const totalReturnsCount = returns.length;
    const returnRate = totalOrders > 0 ? ((totalReturnsCount / (totalOrders + totalReturnsCount)) * 100).toFixed(1) : 0;

    return {
      totalRevenue,
      grossProfit,
      profitMargin,
      totalOrders,
      totalUnits,
      aov,
      returnRate,
    };
  }, [filteredSales, products, returns]);

  // Sales Trend Chart Data
  const trendData = useMemo(() => {
    const map = {};

    filteredSales.forEach(sale => {
      const key = timeRange === '365' || timeRange === 'all'
        ? new Date(sale.createdAt).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
        : new Date(sale.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

      if (!map[key]) {
        map[key] = { name: key, revenue: 0, profit: 0, orders: 0 };
      }
      map[key].revenue += sale.total;
      map[key].orders += 1;

      let cost = 0;
      sale.items.forEach(item => {
        const prod = products.find(p => p.id === item.productId || p._id === item.productId);
        cost += (item.costPrice || prod?.costPrice || (item.price * 0.55)) * item.quantity;
      });
      map[key].profit += (sale.total - cost);
    });

    return Object.values(map);
  }, [filteredSales, products, timeRange]);

  // Sales by Category
  const categorySales = useMemo(() => {
    const map = {};
    filteredSales.forEach(sale => {
      sale.items.forEach(item => {
        const prod = products.find(p => p.id === item.productId || p._id === item.productId);
        const cat = prod?.category || 'Other';
        map[cat] = (map[cat] || 0) + (item.price * item.quantity);
      });
    });

    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredSales, products]);

  // Shoe Size Demand Distribution
  const sizeDemandData = useMemo(() => {
    const map = {};
    filteredSales.forEach(sale => {
      sale.items.forEach(item => {
        const sz = item.size || 'Standard';
        map[sz] = (map[sz] || 0) + item.quantity;
      });
    });

    return Object.entries(map)
      .map(([size, pairs]) => ({ name: `Size ${size}`, pairs }))
      .sort((a, b) => b.pairs - a.pairs);
  }, [filteredSales]);

  // Sales by Payment Mode
  const paymentModeData = useMemo(() => {
    const map = {};
    filteredSales
      .filter(sale => sale.type !== 'refund')
      .forEach(sale => {
        const mode = sale.paymentMode || 'Cash';
        map[mode] = (map[mode] || 0) + sale.total;
      });

    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredSales]);

  // Top Selling Shoes
  const topProducts = useMemo(() => {
    const map = {};
    filteredSales.forEach(sale => {
      sale.items.forEach(item => {
        if (!map[item.productId]) {
          map[item.productId] = {
            id: item.productId,
            name: item.productName,
            sku: item.sku,
            units: 0,
            revenue: 0,
          };
        }
        map[item.productId].units += item.quantity;
        map[item.productId].revenue += item.price * item.quantity;
      });
    });

    return Object.values(map).sort((a, b) => b.units - a.units).slice(0, 5);
  }, [filteredSales]);

  // Dead Stock / Slow Moving Inventory (0 sales in selected period)
  const deadStock = useMemo(() => {
    const soldProductIds = new Set();
    filteredSales.forEach(s => s.items.forEach(i => soldProductIds.add(i.productId)));

    return products.filter(p => !soldProductIds.has(p.id) && !soldProductIds.has(p._id));
  }, [filteredSales, products]);

  return (
    <div className="analytics-page page-enter">
      {/* Filters Toolbar */}
      <div className="analytics-header">
        <div>
          <h2 className="analytics-title">Sales & Performance Analytics</h2>
          <p className="analytics-subtitle">In-depth insights on revenue, margins, best sellers, and shoe size demand velocity</p>
        </div>

        <div className="analytics-filters">
          <div className="analytics-filter-item">
            <Calendar size={16} />
            <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)}>
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="365">This Year</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="analytics-kpi-grid">
        <StatCard
          icon={DollarSign}
          label="Total Revenue"
          value={formatCurrency(kpis.totalRevenue)}
          subValue={`${kpis.totalOrders} total orders`}
          color="primary"
          tooltip="Total money received from sales in this period"
        />
        <StatCard
          icon={TrendingUp}
          label="Estimated Gross Profit"
          value={formatCurrency(kpis.grossProfit)}
          subValue={`${kpis.profitMargin}% profit margin`}
          color="success"
          tooltip="Product profit: Sales revenue minus the wholesale cost of purchasing those shoes"
        />
        <StatCard
          icon={ShoppingBag}
          label="Units Sold"
          value={`${kpis.totalUnits} pairs`}
          subValue={`Avg. ${kpis.totalOrders > 0 ? (kpis.totalUnits / kpis.totalOrders).toFixed(1) : 0} pairs / bill`}
          color="info"
          tooltip="Total number of physical shoe pairs sold in this period"
        />
      </div>

      {/* Charts Grid */}
      <div className="analytics-charts-grid">
        {/* Revenue & Profit Area Chart */}
        <Card className="analytics-chart-card" padding="md">
          <div className="analytics-card-header">
            <h3>Revenue & Gross Profit Trend</h3>
            <Badge variant="primary" size="sm">Trend</Badge>
          </div>
          <div style={{ width: '100%', height: 300 }}>
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c6aff" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#7c6aff" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorProf" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d4aa" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#00d4aa" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="var(--color-text-tertiary)" fontSize={12} />
                  <YAxis stroke="var(--color-text-tertiary)" fontSize={12} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#7c6aff" strokeWidth={2} fill="url(#colorRev)" />
                  <Area type="monotone" dataKey="profit" name="Gross Profit" stroke="#00d4aa" strokeWidth={2} fill="url(#colorProf)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="analytics-empty">No sales data for this period</div>
            )}
          </div>
        </Card>

        {/* Sales by Category Donut */}
        <Card className="analytics-chart-card" padding="md">
          <div className="analytics-card-header">
            <h3>Revenue by Footwear Category</h3>
            <Badge variant="info" size="sm">Breakdown</Badge>
          </div>
          <div style={{ width: '100%', height: 300, display: 'flex', alignItems: 'center' }}>
            {categorySales.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySales}
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categorySales.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="analytics-empty">No category data</div>
            )}
          </div>
        </Card>
      </div>

      {/* Shoe Size Demand & Payment Channels */}
      <div className="analytics-charts-grid">
        {/* Shoe Size Demand Distribution */}
        <Card padding="md">
          <div className="analytics-card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} color="var(--color-accent-primary)" />
              Shoe Size Demand Distribution
            </h3>
            <Badge variant="primary" size="sm">Footwear Insights</Badge>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            {sizeDemandData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sizeDemandData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="var(--color-text-tertiary)" fontSize={12} />
                  <YAxis stroke="var(--color-text-tertiary)" fontSize={12} />
                  <Tooltip formatter={(v) => `${v} pairs`} />
                  <Bar dataKey="pairs" fill="#7c6aff" radius={[6, 6, 0, 0]} name="Pairs Sold" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="analytics-empty">No size data for this period</div>
            )}
          </div>
        </Card>

        {/* Payment Methods */}
        <Card padding="md">
          <div className="analytics-card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CreditCard size={18} color="var(--color-warning)" />
              Sales by Payment Mode
            </h3>
            <Badge variant="warning" size="sm">Channels</Badge>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            {paymentModeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentModeData}
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {paymentModeData.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="analytics-empty">No payment data for this period</div>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Insights: Best Sellers & Slow Moving / Dead Stock */}
      <div className="analytics-tables-grid">
        {/* Best Sellers */}
        <Card padding="md">
          <div className="analytics-card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flame size={18} color="#f59e0b" />
              Top Best-Selling Footwear
            </h3>
          </div>
          <div className="analytics-product-list">
            {topProducts.length > 0 ? (
              topProducts.map((p, idx) => (
                <div key={p.id} className="analytics-product-row">
                  <div className="analytics-rank">#{idx + 1}</div>
                  <div className="analytics-product-info">
                    <strong>{p.name}</strong>
                    <span>{p.sku}</span>
                  </div>
                  <div className="analytics-product-stats">
                    <Badge variant="success" size="sm">{p.units} pairs sold</Badge>
                    <span className="analytics-product-rev">{formatCurrency(p.revenue)}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="analytics-empty">No sales recorded yet</p>
            )}
          </div>
        </Card>

        {/* Slow Moving / Dead Stock */}
        <Card padding="md">
          <div className="analytics-card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={18} color="#ef4444" />
              Slow Moving / Dead Stock
            </h3>
            <Badge variant="danger" size="sm">0 Sales</Badge>
          </div>
          <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginBottom: 12 }}>
            Items with zero sales during the selected timeframe. Consider putting these on discount.
          </p>
          <div className="analytics-product-list">
            {deadStock.length > 0 ? (
              deadStock.slice(0, 5).map(p => {
                const totalStock = Object.values(p.sizes || {}).reduce((a, b) => a + b, 0);
                return (
                  <div key={p.id || p._id} className="analytics-product-row">
                    <div className="analytics-product-info">
                      <strong>{p.name}</strong>
                      <span>{p.brand} · {p.category}</span>
                    </div>
                    <div className="analytics-product-stats">
                      <Badge variant="warning" size="sm">{totalStock} pairs sitting</Badge>
                      <span className="analytics-product-rev">{formatCurrency(p.sellingPrice)}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="analytics-empty">Great job! All stock has had sales activity! 🎉</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
